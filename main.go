package main

import (
	"log"
	"net/http"

	"go-remote-test/health"
)

func main() {
	http.HandleFunc("/health", health.Handler("0.1.0"))
	log.Println("écoute sur :8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}
