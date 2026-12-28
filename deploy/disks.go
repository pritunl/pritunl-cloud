package deploy

import (
	"sync"
	"time"

	"github.com/dropbox/godropbox/container/set"
	"github.com/pritunl/mongo-go-driver/v2/bson"
	"github.com/pritunl/pritunl-cloud/constants"
	"github.com/pritunl/pritunl-cloud/data"
	"github.com/pritunl/pritunl-cloud/database"
	"github.com/pritunl/pritunl-cloud/disk"
	"github.com/pritunl/pritunl-cloud/event"
	"github.com/pritunl/pritunl-cloud/instance"
	"github.com/pritunl/pritunl-cloud/lock"
	"github.com/pritunl/pritunl-cloud/node"
	"github.com/pritunl/pritunl-cloud/settings"
	"github.com/pritunl/pritunl-cloud/state"
	"github.com/pritunl/pritunl-cloud/utils"
	"github.com/pritunl/pritunl-cloud/vm"
	"github.com/sirupsen/logrus"
)

var (
	backupLimiter   = utils.NewLimiter(3)
	backupRetry     = map[bson.ObjectID]time.Time{}
	backupRetryLock = sync.Mutex{}
)

type Disks struct {
	stat *state.State
}

func (d *Disks) release(db *database.Database, clm *disk.Claim,
	dsk *disk.Disk, fields set.Set) (ok bool) {

	err := clm.Release(db, dsk, fields)
	if err != nil {
		if _, lost := err.(*disk.ClaimLostError); lost {
			logrus.WithFields(logrus.Fields{
				"disk_id": dsk.Id.Hex(),
			}).Warn("deploy: Disk action claim lost, changes not committed")
			return
		}

		logrus.WithFields(logrus.Fields{
			"disk_id": dsk.Id.Hex(),
			"error":   err,
		}).Error("deploy: Failed update disk state")
		time.Sleep(5 * time.Second)
		return
	}

	ok = true
	return
}

func (d *Disks) provision(dsk *disk.Disk) {
	acquired, lockId := disk.ActionLock.LockOpen(dsk.Id.Hex())
	if !acquired {
		return
	}

	go func() {
		defer utils.RecoverLog("deploy: Panic in disk action")
		defer disk.ActionLock.Unlock(dsk.Id.Hex(), lockId)

		db := database.GetDatabase()
		defer db.Close()

		if constants.Interrupt {
			return
		}

		clm := disk.NewClaim(dsk)
		defer clm.Stop()

		dsk, err := clm.Acquire(db, bson.M{
			"state": disk.Provision,
		}, nil)
		if err != nil || dsk == nil {
			return
		}

		newSize, err := data.CreateDisk(db, dsk)
		if err != nil {
			if _, ok := err.(*lock.LvmLockedError); ok {
				err = nil

				logrus.WithFields(logrus.Fields{
					"disk_id": dsk.Id.Hex(),
				}).Info("deploy: Disk locked by another node, waiting")
				time.Sleep(time.Duration(
					settings.Hypervisor.LvmLockedDelay) * time.Second)

				return
			}

			logrus.WithFields(logrus.Fields{
				"error": err,
			}).Error("deploy: Failed to provision disk")
			return
		}

		fields := set.NewSet("state")

		dsk.State = disk.Available

		if newSize != 0 {
			fields.Add("size")
			dsk.Size = newSize
		}

		if !d.release(db, clm, dsk, fields) {
			return
		}

		event.PublishDispatch(db, "disk.change")
	}()
}

func (d *Disks) snapshot(dsk *disk.Disk) {
	acquired, lockId := disk.ActionLock.LockOpenTimeout(dsk.Id.Hex(),
		time.Duration(settings.Hypervisor.DiskBackupTimeout)*time.Second)
	if !acquired {
		return
	}

	go func() {
		defer utils.RecoverLog("deploy: Panic in disk action")
		defer disk.ActionLock.Unlock(dsk.Id.Hex(), lockId)

		db := database.GetDatabase()
		defer db.Close()

		if constants.Interrupt {
			return
		}

		clm := disk.NewClaim(dsk)
		defer clm.Stop()

		dsk, err := clm.Acquire(db, bson.M{
			"action": disk.Snapshot,
		}, nil)
		if err != nil || dsk == nil {
			return
		}

		d.syncShape(db, dsk)

		if dsk.Type != disk.Qcow2 {
			logrus.WithFields(logrus.Fields{
				"disk_id":   dsk.Id.Hex(),
				"disk_type": dsk.Type,
			}).Error("deploy: Disk type does not support snapshot")
		} else {
			virt := d.stat.GetVirt(dsk.Instance)

			err := data.CreateSnapshot(db, dsk, virt)
			if err != nil {
				logrus.WithFields(logrus.Fields{
					"error": err,
				}).Error("deploy: Failed to snapshot disk")
			}
		}

		dsk.Action = ""
		if !d.release(db, clm, dsk, set.NewSet("action")) {
			return
		}

		event.PublishDispatch(db, "disk.change")
	}()
}

func (d *Disks) Scan(db *database.Database, dsk *disk.Disk) {
	err := data.ScanDisk(db, dsk)
	if err != nil {
		logrus.WithFields(logrus.Fields{
			"disk_id": dsk.Id.Hex(),
			"error":   err,
		}).Error("deploy: Failed to scan disk file system")

		dsk.Metadata = nil
	}
}

func (d *Disks) expand(dsk *disk.Disk) {
	acquired, lockId := disk.ActionLock.LockOpen(dsk.Id.Hex())
	if !acquired {
		return
	}

	go func() {
		defer utils.RecoverLog("deploy: Panic in disk action")
		defer disk.ActionLock.Unlock(dsk.Id.Hex(), lockId)

		db := database.GetDatabase()
		defer db.Close()

		if constants.Interrupt {
			return
		}

		clm := disk.NewClaim(dsk)
		defer clm.Stop()

		dsk, err := clm.Acquire(db, bson.M{
			"action": disk.Expand,
		}, nil)
		if err != nil || dsk == nil {
			return
		}

		inst := d.stat.GetInstace(dsk.Instance)
		if inst != nil {
			if inst.Action != instance.Stop {
				inst.Action = instance.Stop

				logrus.WithFields(logrus.Fields{
					"instance_id": inst.Id.Hex(),
					"disk_id":     dsk.Id.Hex(),
				}).Info("deploy: Stopping instance for resize")

				err := inst.CommitFields(db, set.NewSet("action"))
				if err != nil {
					logrus.WithFields(logrus.Fields{
						"error": err,
					}).Error("deploy: Failed to commit instance action")
					return
				}

				return
			}

			virt := d.stat.GetVirt(inst.Id)
			if virt != nil && virt.State != vm.Stopped &&
				virt.State != vm.Failed {

				return
			}
		}

		d.syncShape(db, dsk)

		fields := set.NewSet("action", "size", "new_size")

		err = data.ExpandDisk(db, dsk)
		if err != nil {
			if _, ok := err.(*lock.LvmLockedError); ok {
				err = nil

				logrus.WithFields(logrus.Fields{
					"disk_id": dsk.Id.Hex(),
				}).Info("deploy: Disk locked by another node, waiting")
				time.Sleep(time.Duration(
					settings.Hypervisor.LvmLockedDelay) * time.Second)

				return
			}

			logrus.WithFields(logrus.Fields{
				"error": err,
			}).Error("deploy: Failed to expand disk")
		} else {
			d.Scan(db, dsk)
			fields.Add("metadata")
		}

		dsk.Action = ""
		dsk.NewSize = 0
		if !d.release(db, clm, dsk, fields) {
			return
		}

		event.PublishDispatch(db, "disk.change")
	}()
}

func (d *Disks) resize(dsk *disk.Disk) {
	acquired, lockId := disk.ActionLock.LockOpen(dsk.Id.Hex())
	if !acquired {
		return
	}

	go func() {
		defer utils.RecoverLog("deploy: Panic in disk action")
		defer disk.ActionLock.Unlock(dsk.Id.Hex(), lockId)

		db := database.GetDatabase()
		defer db.Close()

		if constants.Interrupt {
			return
		}

		clm := disk.NewClaim(dsk)
		defer clm.Stop()

		dsk, err := clm.Acquire(db, bson.M{
			"action": disk.Resize,
		}, nil)
		if err != nil || dsk == nil {
			return
		}

		stopped := true
		inst := d.stat.GetInstace(dsk.Instance)
		if inst != nil {
			if inst.Action != instance.Stop {
				stopped = false
			} else {
				virt := d.stat.GetVirt(inst.Id)
				if virt != nil && virt.State != vm.Stopped &&
					virt.State != vm.Failed {

					return
				}
			}
		}

		if stopped {
			if d.stat.DiskInUse(dsk.Instance, dsk.Id) {
				return
			}

			d.syncShape(db, dsk)

			err = data.ResizeDisk(db, dsk)
			if err != nil {
				if _, ok := err.(*lock.LvmLockedError); ok {
					err = nil

					logrus.WithFields(logrus.Fields{
						"disk_id": dsk.Id.Hex(),
					}).Info("deploy: Disk locked by another node, waiting")
					time.Sleep(time.Duration(
						settings.Hypervisor.LvmLockedDelay) * time.Second)

					return
				}

				logrus.WithFields(logrus.Fields{
					"disk_id": dsk.Id.Hex(),
					"error":   err,
				}).Error("deploy: Failed to resize disk")
			}
		} else {
			logrus.WithFields(logrus.Fields{
				"disk_id":     dsk.Id.Hex(),
				"instance_id": inst.Id.Hex(),
			}).Warn("deploy: Instance not stopped, disk resize canceled")
		}

		dsk.Action = ""
		dsk.ActionData = nil
		if !d.release(db, clm, dsk, set.NewSet(
			"action", "action_data", "metadata")) {

			return
		}

		event.PublishDispatch(db, "disk.change")
	}()
}

func (d *Disks) backup(dsk *disk.Disk) {
	if !backupLimiter.Acquire() {
		return
	}

	acquired, lockId := disk.ActionLock.LockOpenTimeout(dsk.Id.Hex(),
		time.Duration(settings.Hypervisor.DiskBackupTimeout)*time.Second)
	if !acquired {
		backupLimiter.Release()
		return
	}

	go func() {
		defer utils.RecoverLog("deploy: Panic in disk action")
		defer func() {
			time.Sleep(1 * time.Second)
			disk.ActionLock.Unlock(dsk.Id.Hex(), lockId)
			backupLimiter.Release()
		}()

		db := database.GetDatabase()
		defer db.Close()

		if constants.Interrupt {
			return
		}

		clm := disk.NewClaim(dsk)
		defer clm.Stop()

		dsk, err := clm.Acquire(db, bson.M{
			"action": disk.Backup,
		}, nil)
		if err != nil || dsk == nil {
			return
		}

		d.syncShape(db, dsk)

		if dsk.Type != disk.Qcow2 {
			logrus.WithFields(logrus.Fields{
				"disk_id":   dsk.Id.Hex(),
				"disk_type": dsk.Type,
			}).Error("deploy: Disk type does not support backup")
		} else {
			virt := d.stat.GetVirt(dsk.Instance)

			err := data.CreateBackup(db, dsk, virt)
			if err != nil {
				logrus.WithFields(logrus.Fields{
					"error": err,
				}).Error("deploy: Failed to backup disk")
			}
		}

		dsk.Action = ""
		if !d.release(db, clm, dsk, set.NewSet("action")) {
			return
		}

		event.PublishDispatch(db, "disk.change")
		event.PublishDispatch(db, "image.change")
	}()
}

func (d *Disks) restore(dsk *disk.Disk) {
	if !backupLimiter.Acquire() {
		return
	}

	acquired, lockId := disk.ActionLock.LockOpenTimeout(dsk.Id.Hex(),
		time.Duration(settings.Hypervisor.DiskBackupTimeout)*time.Second)
	if !acquired {
		backupLimiter.Release()
		return
	}

	go func() {
		defer utils.RecoverLog("deploy: Panic in disk action")
		defer func() {
			time.Sleep(1 * time.Second)
			disk.ActionLock.Unlock(dsk.Id.Hex(), lockId)
			backupLimiter.Release()
		}()

		db := database.GetDatabase()
		defer db.Close()

		if constants.Interrupt {
			return
		}

		clm := disk.NewClaim(dsk)
		defer clm.Stop()

		dsk, err := clm.Acquire(db, bson.M{
			"action": disk.Restore,
		}, nil)
		if err != nil || dsk == nil {
			return
		}

		inst := d.stat.GetInstace(dsk.Instance)
		if inst != nil {
			if inst.Action != instance.Stop {
				inst.Action = instance.Stop

				logrus.WithFields(logrus.Fields{
					"instance_id": inst.Id.Hex(),
					"disk_id":     dsk.Id.Hex(),
				}).Info("deploy: Stopping instance for restore")

				err := inst.CommitFields(db, set.NewSet("action"))
				if err != nil {
					logrus.WithFields(logrus.Fields{
						"error": err,
					}).Error("deploy: Failed to commit instance action")
					return
				}

				return
			}

			virt := d.stat.GetVirt(inst.Id)
			if virt != nil && virt.State != vm.Stopped &&
				virt.State != vm.Failed {

				return
			}
		}

		d.syncShape(db, dsk)

		fields := set.NewSet("action")

		if dsk.Type != disk.Qcow2 {
			logrus.WithFields(logrus.Fields{
				"disk_id":   dsk.Id.Hex(),
				"disk_type": dsk.Type,
			}).Error("deploy: Disk type does not support restore")
		} else {
			err := data.RestoreBackup(db, dsk)
			if err != nil {
				logrus.WithFields(logrus.Fields{
					"disk_id": dsk.Id.Hex(),
					"error":   err,
				}).Error("deploy: Failed to restore disk")
			} else {
				d.Scan(db, dsk)
				fields.Add("metadata")
			}
		}

		dsk.Action = ""
		if !d.release(db, clm, dsk, fields) {
			return
		}

		event.PublishDispatch(db, "disk.change")
	}()
}

func (d *Disks) destroy(db *database.Database, dsk *disk.Disk) {
	var inst *instance.Instance
	if !dsk.Instance.IsZero() {
		inst = d.stat.GetInstace(dsk.Instance)
	}

	if d.stat.DiskInUse(dsk.Instance, dsk.Id) {
		return
	}

	acquired, lockId := disk.ActionLock.LockOpen(dsk.Id.Hex())
	if !acquired {
		return
	}

	go func() {
		defer utils.RecoverLog("deploy: Panic in disk action")
		defer disk.ActionLock.Unlock(dsk.Id.Hex(), lockId)

		db := database.GetDatabase()
		defer db.Close()

		if constants.Interrupt {
			return
		}

		clm := disk.NewClaim(dsk)
		defer clm.Stop()

		dsk, err := clm.Acquire(db, bson.M{
			"action": disk.Destroy,
		}, nil)
		if err != nil || dsk == nil {
			return
		}

		if dsk.DeleteProtection {
			logrus.WithFields(logrus.Fields{
				"disk_id": dsk.Id.Hex(),
			}).Info("deploy: Delete protection ignore disk destroy")

			dsk.Action = ""
			_ = clm.Release(db, dsk, set.NewSet("action"))

			event.PublishDispatch(db, "disk.change")

			return
		}

		if inst != nil && inst.DeleteProtection {
			logrus.WithFields(logrus.Fields{
				"disk_id": dsk.Id.Hex(),
			}).Info("deploy: Instance delete protection ignore disk destroy")

			dsk.Action = ""
			_ = clm.Release(db, dsk, set.NewSet("action"))

			event.PublishDispatch(db, "disk.change")

			return
		}

		d.syncShape(db, dsk)

		err = dsk.Destroy(db)
		if err != nil {
			if _, ok := err.(*lock.LvmLockedError); ok {
				err = nil

				logrus.WithFields(logrus.Fields{
					"disk_id": dsk.Id.Hex(),
				}).Info("deploy: Disk locked by another node, waiting")
				time.Sleep(time.Duration(
					settings.Hypervisor.LvmLockedDelay) * time.Second)

				return
			}

			logrus.WithFields(logrus.Fields{
				"error": err,
			}).Error("deploy: Failed to destroy disk")
			time.Sleep(5 * time.Second)
			return
		}

		event.PublishDispatch(db, "disk.change")
	}()
}

func (d *Disks) scheduleBackup(dsk *disk.Disk) {
	if time.Since(dsk.LastBackup) < 24*time.Hour {
		return
	}

	backupRetryLock.Lock()
	backupDelay := time.Now().Before(backupRetry[dsk.Id])
	backupRetryLock.Unlock()

	if backupDelay {
		return
	}

	if !backupLimiter.Acquire() {
		return
	}

	acquired, lockId := disk.ActionLock.LockOpenTimeout(dsk.Id.Hex(),
		time.Duration(settings.Hypervisor.DiskBackupTimeout)*time.Second)
	if !acquired {
		backupLimiter.Release()
		return
	}

	go func() {
		defer utils.RecoverLog("deploy: Panic in disk action")
		defer func() {
			time.Sleep(1 * time.Second)
			disk.ActionLock.Unlock(dsk.Id.Hex(), lockId)
			backupLimiter.Release()
		}()

		db := database.GetDatabase()
		defer db.Close()

		if constants.Interrupt {
			return
		}

		clm := disk.NewClaim(dsk)
		defer clm.Stop()

		dsk, err := clm.Acquire(db, bson.M{
			"state": bson.M{
				"$in": []string{disk.Available, disk.Attached},
			},
			"action": bson.M{
				"$in": []interface{}{"", nil},
			},
		}, bson.M{
			"action": disk.Backup,
		})
		if err != nil || dsk == nil {
			return
		}

		logrus.WithFields(logrus.Fields{
			"disk_id": dsk.Id.Hex(),
		}).Info("deploy: Scheduling automatic disk backup")

		event.PublishDispatch(db, "disk.change")

		virt := d.stat.GetVirt(dsk.Instance)

		d.syncShape(db, dsk)

		fields := set.NewSet("action")

		err = data.CreateBackup(db, dsk, virt)
		if err != nil {
			logrus.WithFields(logrus.Fields{
				"error": err,
			}).Error("deploy: Failed to backup disk")

			backupRetryLock.Lock()
			backupRetry[dsk.Id] = time.Now().Add(time.Duration(
				settings.Hypervisor.BackupRetryDelay) * time.Second)
			backupRetryLock.Unlock()
		} else {
			dsk.LastBackup = time.Now()
			fields.Add("last_backup")

			backupRetryLock.Lock()
			delete(backupRetry, dsk.Id)
			backupRetryLock.Unlock()
		}

		dsk.Action = ""
		if !d.release(db, clm, dsk, fields) {
			return
		}

		event.PublishDispatch(db, "disk.change")
		event.PublishDispatch(db, "image.change")
	}()
}

func (d *Disks) owned(db *database.Database, dsk *disk.Disk) bool {
	if dsk.Type != disk.Lvm || dsk.Instance.IsZero() {
		return true
	}

	if d.stat.GetInstace(dsk.Instance) != nil {
		return true
	}

	if dsk.State != disk.Provision && dsk.Action == "" {
		return false
	}

	exists, err := instance.Exists(db, dsk.Instance)
	if err != nil {
		logrus.WithFields(logrus.Fields{
			"disk_id":     dsk.Id.Hex(),
			"instance_id": dsk.Instance.Hex(),
			"error":       err,
		}).Error("deploy: Failed to check disk instance")
		return false
	}

	return !exists
}

func (d *Disks) syncShape(db *database.Database, dsk *disk.Disk) {
	_, err := dsk.SyncShape(db, node.Self, d.stat.DiskShapes())
	if err != nil {
		logrus.WithFields(logrus.Fields{
			"disk_id": dsk.Id.Hex(),
			"error":   err,
		}).Error("deploy: Failed to sync disk shape")
	}
}

func (d *Disks) Deploy(db *database.Database) (err error) {
	disks := d.stat.Disks()

	backupHour := settings.System.DiskBackupTime
	backupWindow := settings.System.DiskBackupWindow
	utcHour := time.Now().UTC().Hour()
	backupActive := false
	if utcHour >= backupHour && utcHour <= (backupHour+backupWindow) {
		backupActive = true
	}

	for _, dsk := range disks {
		if dsk.Check(node.Self.Id) || !d.owned(db, dsk) {
			continue
		}

		if dsk.State == disk.Provision {
			d.provision(dsk)
		} else if dsk.IsActive() {
			switch dsk.Action {
			case disk.Snapshot:
				d.snapshot(dsk)
				break
			case disk.Backup:
				d.backup(dsk)
				break
			case disk.Restore:
				d.restore(dsk)
				break
			case disk.Expand:
				d.expand(dsk)
				break
			case disk.Resize:
				d.resize(dsk)
				break
			case disk.Destroy:
				d.destroy(db, dsk)
				break
			default:
				if backupActive && dsk.Backup && dsk.Type == disk.Qcow2 {
					d.scheduleBackup(dsk)
				}
				break
			}
		}
	}

	return
}

func NewDisks(stat *state.State) *Disks {
	return &Disks{
		stat: stat,
	}
}
