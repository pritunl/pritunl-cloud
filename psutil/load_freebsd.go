package psutil

import (
	"encoding/binary"
	"runtime"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-cloud/errortypes"
	"github.com/pritunl/pritunl-cloud/utils"
	"golang.org/x/sys/unix"
)

func LoadAverage() (ld *LoadStat, err error) {
	count := runtime.NumCPU()
	countFloat := float64(count)

	loadavgRaw, err := unix.SysctlRaw("vm.loadavg")
	if err != nil {
		err = &errortypes.ReadError{
			errors.Wrap(err, "psutil: Failed to read loadavg"),
		}
		return
	}

	if len(loadavgRaw) < 12 {
		err = &errortypes.ReadError{
			errors.New("psutil: Invalid loadavg size"),
		}
		return
	}

	fscale := float64(1 << 11)
	if len(loadavgRaw) >= 20 {
		readFscale := float64(binary.LittleEndian.Uint32(loadavgRaw[16:20]))
		if readFscale > 0 {
			fscale = readFscale
		}
	}

	load1 := float64(binary.LittleEndian.Uint32(loadavgRaw[0:4])) / fscale
	load5 := float64(binary.LittleEndian.Uint32(loadavgRaw[4:8])) / fscale
	load15 := float64(binary.LittleEndian.Uint32(loadavgRaw[8:12])) / fscale

	ld = &LoadStat{
		CpuUnits: count,
		Load1:    utils.ToFixed(load1/countFloat*100, 2),
		Load5:    utils.ToFixed(load5/countFloat*100, 2),
		Load15:   utils.ToFixed(load15/countFloat*100, 2),
	}

	return
}
