import Ajv from "ajv";
import { CONFIG_SCHEMA, SCENARIO_SCHEMA } from "./schemas.js";

const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
const validateConfigSchema = ajv.compile(CONFIG_SCHEMA);
const validateScenarioSchema = ajv.compile(SCENARIO_SCHEMA);

/** Turns an Ajv instancePath into a field path: "/steps/0/args/1" becomes "steps[0].args[1]", "" becomes "(root)". */
function fieldPath(instancePath) {
  if (!instancePath) return "(root)";
  return instancePath
    .slice(1)
    .split("/")
    .map((part, i) => (/^\d+$/.test(part) ? `[${part}]` : `${i === 0 ? "" : "."}${part}`))
    .join("");
}

/** Formats Ajv errors as "<field path> <message> (<params>)", e.g. "steps[0] must have required property 'as' (missingProperty: as)". */
export function formatAjvErrors(errors) {
  return (errors || []).map((e) => {
    const params = Object.entries(e.params || {})
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(" | ") : value}`)
      .join(", ");
    return `${fieldPath(e.instancePath)} ${e.message}${params ? ` (${params})` : ""}`;
  });
}

/** Validates a parsed seed config object against the schema. Returns { valid, errors }. */
export function validateConfig(config) {
  const valid = validateConfigSchema(config);
  return { valid, errors: valid ? [] : formatAjvErrors(validateConfigSchema.errors) };
}

/** Validates a parsed scenario object against the schema. Returns { valid, errors }. */
export function validateScenario(scenario) {
  const valid = validateScenarioSchema(scenario);
  return { valid, errors: valid ? [] : formatAjvErrors(validateScenarioSchema.errors) };
}
