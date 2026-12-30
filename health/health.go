// Package health expose un endpoint HTTP indiquant l'état du service.
package health

import (
	"encoding/json"
	"net/http"
)

// Response est le corps JSON renvoyé par Handler.
type Response struct {
	Status  string `json:"status"`
	Version string `json:"version"`
}

// Handler répond 200 avec l'état et la version du service.
// Seules les méthodes GET et HEAD sont acceptées.
func Handler(version string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(Response{Status: "ok", Version: version})
	}
}
