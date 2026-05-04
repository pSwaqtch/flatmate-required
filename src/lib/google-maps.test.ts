import test from "node:test";
import assert from "node:assert/strict";
import { waitForGoogleMapsReady } from "./google-maps.ts";

type MockWindow = Window & typeof globalThis & {
  google: {
    maps: {
      Map?: typeof google.maps.Map;
      marker?: {
        AdvancedMarkerElement?: typeof google.maps.marker.AdvancedMarkerElement;
      };
      places?: {
        PlaceAutocompleteElement?: typeof google.maps.places.PlaceAutocompleteElement;
      };
    };
  };
};

test("waitForGoogleMapsReady resolves only after the Map constructor exists", async () => {
  const originalWindow = globalThis.window;

  try {
    globalThis.window = { google: { maps: {} } } as MockWindow;
    const mockWindow = globalThis.window as MockWindow;

    const promise = waitForGoogleMapsReady(200, 10);

    setTimeout(() => {
      mockWindow.google.maps.Map = function Map() {};
      mockWindow.google.maps.marker = {
        AdvancedMarkerElement: function AdvancedMarkerElement() {},
      };
      mockWindow.google.maps.places = {
        PlaceAutocompleteElement: function PlaceAutocompleteElement() {},
      };
    }, 30);

    await assert.doesNotReject(promise);
  } finally {
    globalThis.window = originalWindow;
  }
});
