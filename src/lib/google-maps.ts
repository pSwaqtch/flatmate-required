let loadPromise: Promise<void> | null = null;

function getGoogleMapsNamespace() {
  if (typeof window === "undefined") return null;
  return (window as Window & typeof globalThis & { google?: typeof google }).google;
}

export function waitForGoogleMapsReady(timeoutMs = 10000, pollMs = 50): Promise<void> {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();

    const tick = () => {
      const g = getGoogleMapsNamespace();
      const ready =
        !!g?.maps?.Map &&
        !!g?.maps?.marker?.AdvancedMarkerElement &&
        !!g?.maps?.places?.PlaceAutocompleteElement;

      if (ready) {
        resolve();
        return;
      }

      if (Date.now() - startedAt >= timeoutMs) {
        reject(new Error("Google Maps API did not finish initializing in time"));
        return;
      }

      setTimeout(tick, pollMs);
    };

    tick();
  });
}

export function loadGoogleMaps(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const g = (window as Window & typeof globalThis & { google?: typeof google }).google;
  if (g?.maps?.Map && g.maps.marker?.AdvancedMarkerElement && g.maps.places?.PlaceAutocompleteElement) {
    return Promise.resolve();
  }
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    // If any Maps script is already on the page (e.g. loaded by extended-component-library),
    // poll until google.maps is available rather than injecting a second script.
    const anyScript = Array.from(document.querySelectorAll("script")).find(
      (s) => s.src.includes("maps.googleapis.com/maps/api/js")
    );

    if (anyScript) {
      waitForGoogleMapsReady()
        .then(resolve)
        .catch((error) => {
          loadPromise = null;
          reject(error);
        });
      return;
    }

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
    const s = document.createElement("script");
    s.id = "gmaps-script";
    s.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&loading=async&libraries=places,marker&v=beta`;
    s.async = true;
    s.defer = true;
    s.onload = () => {
      waitForGoogleMapsReady()
        .then(resolve)
        .catch((error) => {
          loadPromise = null;
          reject(error);
        });
    };
    s.onerror = (error) => {
      loadPromise = null;
      reject(error);
    };
    document.head.appendChild(s);
  });

  return loadPromise;
}
