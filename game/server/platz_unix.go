//go:build linux || darwin

package server

import "syscall"

// frei nennt den freien Platz in Bytes, -1 wenn er sich nicht feststellen laesst.
func frei(ordner string) int64 {
	var s syscall.Statfs_t
	if syscall.Statfs(ordner, &s) != nil {
		return -1
	}
	return int64(s.Bavail) * int64(s.Bsize)
}
