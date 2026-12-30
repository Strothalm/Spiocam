//go:build !linux && !darwin

package server

func frei(string) int64 { return -1 }
