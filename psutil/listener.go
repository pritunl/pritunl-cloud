package psutil

type Listener struct {
	Protocol string
	Address  string
	Port     uint16
	Pid      int
	Name     string
}

func GetListeners() (listeners []*Listener, err error) {
	items, err := listenerList()
	if err != nil {
		return
	}

	low, high := localPortRange()

	listeners = []*Listener{}
	for _, item := range items {
		if item.Protocol == "udp" && item.Port >= low && item.Port <= high {
			continue
		}

		listeners = append(listeners, item)
	}

	return
}
