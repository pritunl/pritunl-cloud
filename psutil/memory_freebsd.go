package psutil

import (
	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-cloud/errortypes"
	"golang.org/x/sys/unix"
)

func getSysctlUint64(name string) (uint64, error) {
	value32, err := unix.SysctlUint32(name)
	if err == nil {
		return uint64(value32), nil
	}
	return unix.SysctlUint64(name)
}

func GetMemInfo() (info *MemInfo, err error) {
	info = &MemInfo{}

	pageSize, err := getSysctlUint64("hw.pagesize")
	if err != nil {
		return nil, &errortypes.ReadError{
			errors.Wrap(err, "psutil: Failed to read pagesize"),
		}
	}

	physmem, err := getSysctlUint64("hw.physmem")
	if err != nil {
		return nil, &errortypes.ReadError{
			errors.Wrap(err, "psutil: Failed to read physmem"),
		}
	}

	freePages, err := getSysctlUint64("vm.stats.vm.v_free_count")
	if err != nil {
		return nil, &errortypes.ReadError{
			errors.Wrap(err, "psutil: Failed to read free count"),
		}
	}

	activePages, err := getSysctlUint64("vm.stats.vm.v_active_count")
	if err != nil {
		return nil, &errortypes.ReadError{
			errors.Wrap(err, "psutil: Failed to read active count"),
		}
	}

	inactivePages, err := getSysctlUint64("vm.stats.vm.v_inactive_count")
	if err != nil {
		return nil, &errortypes.ReadError{
			errors.Wrap(err, "psutil: Failed to read inactive count"),
		}
	}

	wiredPages, err := getSysctlUint64("vm.stats.vm.v_wire_count")
	if err != nil {
		return nil, &errortypes.ReadError{
			errors.Wrap(err, "psutil: Failed to read wired count"),
		}
	}

	laundryPages, _ := getSysctlUint64("vm.stats.vm.v_laundry_count")
	cachePages, _ := getSysctlUint64("vm.stats.vm.v_cache_count")

	availablePages := freePages + inactivePages + laundryPages + cachePages
	usedPages := activePages + wiredPages

	info.Total = physmem / 1024
	info.Free = freePages * pageSize / 1024
	info.Available = availablePages * pageSize / 1024
	info.Cached = (inactivePages + laundryPages + cachePages) *
		pageSize / 1024
	info.Used = usedPages * pageSize / 1024

	if physmem > 0 {
		info.UsedPercent = float64(usedPages*pageSize) /
			float64(physmem) * 100.0
	}

	return info, nil
}
