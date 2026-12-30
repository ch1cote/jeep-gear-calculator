/**
 * Encodes a configuration object into a URL query string.
 * @param {Object} config - The configuration object.
 * @returns {string} The encoded query string.
 */
export function encodeConfigToQuery(config) {
  const params = new URLSearchParams();
  Object.entries(config).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  return params.toString();
}

/**
 * Decodes a configuration object from URLSearchParams.
 * @param {URLSearchParams} searchParams - The URL search parameters.
 * @returns {Object} The decoded configuration object.
 */
export function decodeConfigFromQuery(searchParams) {
  const config = {};
  searchParams.forEach((value, key) => {
    if (value === "") return;
    
    // Try to parse as number if it is a valid numeric string
    const numValue = Number(value);
    if (!isNaN(numValue) && value.trim() !== "") {
      config[key] = numValue;
    } else {
      config[key] = value;
    }
  });
  return config;
}
