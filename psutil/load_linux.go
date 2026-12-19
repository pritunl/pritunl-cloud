package psutil

import (
	"io/ioutil"
	"runtime"
	"strconv"
	"strings"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-cloud/errortypes"
	"github.com/pritunl/pritunl-cloud/utils"
)

func LoadAverage() (ld *LoadStat, err error) {
	count := runtime.NumCPU()
	countFloat := float64(count)
	_ = countFloat

	ld = &LoadStat{}

	line, err := ioutil.ReadFile("/proc/loadavg")
	if err != nil {
		err = &errortypes.ReadError{
			errors.Wrap(err, "psutil: Failed to read loadavg"),
		}
		return
	}

	values := strings.Fields(string(line))
	if len(values) < 3 {
		err = &errortypes.ParseError{
			errors.Wrap(err, "psutil: Invalid loadavg data"),
		}
		return
	}

	load1, err := strconv.ParseFloat(values[0], 64)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "psutil: Invalid load1 data"),
		}
		return
	}
	load5, err := strconv.ParseFloat(values[1], 64)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "psutil: Invalid load5 data"),
		}
		return
	}
	load15, err := strconv.ParseFloat(values[2], 64)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "psutil: Invalid load15 data"),
		}
		return
	}

	ld = &LoadStat{
		CpuUnits: count,
		Load1:    utils.ToFixed(load1/countFloat*100, 2),
		Load5:    utils.ToFixed(load5/countFloat*100, 2),
		Load15:   utils.ToFixed(load15/countFloat*100, 2),
	}

	return
}
