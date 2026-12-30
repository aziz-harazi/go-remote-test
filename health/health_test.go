package health

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHandlerReturnsStatus(t *testing.T) {
	rec := httptest.NewRecorder()
	Handler("1.2.3")(rec, httptest.NewRequest(http.MethodGet, "/health", nil))

	if rec.Code != http.StatusOK {
		t.Fatalf("code = %d, attendu 200", rec.Code)
	}
	if ct := rec.Header().Get("Content-Type"); ct != "application/json" {
		t.Errorf("Content-Type = %q", ct)
	}
	var got Response
	if err := json.NewDecoder(rec.Body).Decode(&got); err != nil {
		t.Fatal(err)
	}
	if want := (Response{Status: "ok", Version: "1.2.3"}); got != want {
		t.Errorf("réponse = %+v, attendu %+v", got, want)
	}
}

func TestHandlerMethods(t *testing.T) {
	tests := map[string]int{
		http.MethodGet:    http.StatusOK,
		http.MethodHead:   http.StatusOK,
		http.MethodPost:   http.StatusMethodNotAllowed,
		http.MethodDelete: http.StatusMethodNotAllowed,
	}
	for method, want := range tests {
		t.Run(method, func(t *testing.T) {
			rec := httptest.NewRecorder()
			Handler("dev")(rec, httptest.NewRequest(method, "/health", nil))
			if rec.Code != want {
				t.Errorf("code = %d, attendu %d", rec.Code, want)
			}
			if want == http.StatusMethodNotAllowed && rec.Header().Get("Allow") != "GET, HEAD" {
				t.Errorf("Allow = %q", rec.Header().Get("Allow"))
			}
		})
	}
}
