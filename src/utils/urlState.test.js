import { describe, it, expect } from "vitest";
import { encodeConfigToQuery, decodeConfigFromQuery } from "./urlState";

describe("urlState utils", () => {
  const testConfig = {
    platform: "JL",
    trim: "Rubicon",
    axleRatio: 4.1,
    transmission: "8HP75",
    tcaseLowRatio: 2.72,
    nominalTireDiameterInches: 35,
    actualTireDiameterInches: 37.2,
  };

  describe("encodeConfigToQuery", () => {
    it("encodes a full config object correctly", () => {
      const queryString = encodeConfigToQuery(testConfig);
      const params = new URLSearchParams(queryString);
      
      expect(params.get("platform")).toBe("JL");
      expect(params.get("trim")).toBe("Rubicon");
      expect(params.get("axleRatio")).toBe("4.1");
      expect(params.get("transmission")).toBe("8HP75");
      expect(params.get("tcaseLowRatio")).toBe("2.72");
      expect(params.get("nominalTireDiameterInches")).toBe("35");
      expect(params.get("actualTireDiameterInches")).toBe("37.2");
    });

    it("handles empty or null values by omitting them", () => {
      const partialConfig = {
        platform: "JL",
        trim: "",
        axleRatio: null,
        transmission: undefined,
      };
      const queryString = encodeConfigToQuery(partialConfig);
      const params = new URLSearchParams(queryString);
      
      expect(params.get("platform")).toBe("JL");
      expect(params.has("trim")).toBe(false);
      expect(params.has("axleRatio")).toBe(false);
      expect(params.has("transmission")).toBe(false);
    });
  });

  describe("decodeConfigFromQuery", () => {
    it("decodes a query string back to the original config object", () => {
      const queryString = "platform=JL&trim=Rubicon&axleRatio=4.1&transmission=8HP75&tcaseLowRatio=2.72&nominalTireDiameterInches=35&actualTireDiameterInches=37.2";
      const params = new URLSearchParams(queryString);
      const decodedConfig = decodeConfigFromQuery(params);
      
      expect(decodedConfig).toEqual(testConfig);
    });

    it("handles numeric strings correctly", () => {
      const queryString = "axleRatio=4.88&nominalTireDiameterInches=37";
      const params = new URLSearchParams(queryString);
      const decodedConfig = decodeConfigFromQuery(params);
      
      expect(decodedConfig.axleRatio).toBe(4.88);
      expect(decodedConfig.nominalTireDiameterInches).toBe(37);
    });

    it("handles string values correctly", () => {
      const queryString = "platform=JT&trim=Rubicon";
      const params = new URLSearchParams(queryString);
      const decodedConfig = decodeConfigFromQuery(params);
      
      expect(decodedConfig.platform).toBe("JT");
      expect(decodedConfig.trim).toBe("Rubicon");
    });

    it("ignores empty values", () => {
      const queryString = "platform=JL&trim=&axleRatio=";
      const params = new URLSearchParams(queryString);
      const decodedConfig = decodeConfigFromQuery(params);
      
      expect(decodedConfig).toEqual({ platform: "JL" });
    });
  });

  describe("round-trip consistency", () => {
    it("ensures encode followed by decode returns the same config (for numeric/string values)", () => {
      const queryString = encodeConfigToQuery(testConfig);
      const params = new URLSearchParams(queryString);
      const decodedConfig = decodeConfigFromQuery(params);
      
      expect(decodedConfig).toEqual(testConfig);
    });
  });
});
