import * as RegistrationForm from "../models/registrationForm.model.js";
import { randomUUID } from "crypto";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fieldTypes = new Set([
  "text",
  "textarea",
  "email",
  "phone",
  "number",
  "dropdown",
  "radio",
  "checkbox",
  "date",
]);
const choiceTypes = new Set(["dropdown", "radio", "checkbox"]);
const reservedNames = new Set(["name", "email", "phone"]);
const validId = (id) => typeof id === "string" && uuidPattern.test(id);

const normalizeField = (field) => {
  if (!field || typeof field !== "object" || Array.isArray(field)) {
    return { error: "Each field must be an object" };
  }
  if (
    typeof field.name !== "string" ||
    !/^[a-z][a-z0-9_]{0,63}$/.test(field.name)
  ) {
    return {
      error: "Field name must use lowercase letters, digits, and underscores",
    };
  }
  if (reservedNames.has(field.name))
    return { error: `${field.name} is reserved for participant details` };
  if (
    typeof field.label !== "string" ||
    !field.label.trim() ||
    field.label.length > 255
  ) {
    return {
      error: "Field label is required and must be 255 characters or fewer",
    };
  }
  if (!fieldTypes.has(field.type))
    return { error: "Unsupported registration field type" };
  if (field.required != null && typeof field.required !== "boolean") {
    return { error: "Field required must be a boolean" };
  }
  let options = [];
  if (choiceTypes.has(field.type)) {
    if (
      !Array.isArray(field.options) ||
      field.options.length === 0 ||
      field.options.some(
        (option) =>
          typeof option !== "string" || !option.trim() || option.length > 255,
      ) ||
      new Set(field.options.map((option) => option.trim())).size !==
        field.options.length
    ) {
      return {
        error: "Choice fields need a non-empty array of unique string options",
      };
    }
    options = field.options.map((option) => option.trim());
  } else if (
    field.options != null &&
    (!Array.isArray(field.options) || field.options.length > 0)
  ) {
    return {
      error: "Only dropdown, radio, and checkbox fields can have options",
    };
  }
  const id = field.id ?? randomUUID();
  if (!validId(id)) return { error: "Field id must be a UUID" };
  return {
    value: {
      id,
      name: field.name,
      label: field.label.trim(),
      type: field.type,
      required: field.required ?? false,
      ...(choiceTypes.has(field.type) ? { options } : {}),
    },
  };
};

const validateForm = (body) => {
  if (
    body.title != null &&
    (typeof body.title !== "string" || body.title.length > 255)
  ) {
    return {
      error: "title must be a string of at most 255 characters or null",
    };
  }
  if (body.description != null && typeof body.description !== "string") {
    return { error: "description must be a string or null" };
  }
  if (!Array.isArray(body.fields)) return { error: "fields must be an array" };
  const fields = [];
  const ids = new Set();
  const names = new Set();
  for (const rawField of body.fields) {
    const normalized = normalizeField(rawField);
    if (normalized.error) return normalized;
    if (ids.has(normalized.value.id) || names.has(normalized.value.name)) {
      return { error: "Field ids and names must be unique" };
    }
    ids.add(normalized.value.id);
    names.add(normalized.value.name);
    fields.push(normalized.value);
  }
  return {
    value: {
      title: body.title ?? "Event Registration",
      description: body.description ?? null,
      fields,
    },
  };
};

const reportError = (operation, error) =>
  console.error(`${operation} failed:`, error?.code || "UNKNOWN_ERROR");

const badRequest = (res, message, status = 400) =>
  res.status(status).json({ success: false, message });

export const getRegistrationForm = async (req, res) => {
  try {
    if (!validId(req.params.eventId))
      return badRequest(res, "Invalid event id");
    const form = await RegistrationForm.getRegistrationForm(
      req.params.eventId,
      req.user.id,
    );
    if (!form) return badRequest(res, "Registration form not found", 404);
    return res.status(200).json({ success: true, data: form });
  } catch (error) {
    reportError("Get registration form", error);
    return badRequest(res, "Internal server error", 500);
  }
};

export const createRegistrationForm = async (req, res) => {
  try {
    if (!validId(req.params.eventId))
      return badRequest(res, "Invalid event id");
    const validation = validateForm(req.body ?? {});
    if (validation.error) return badRequest(res, validation.error);
    const id = await RegistrationForm.createRegistrationForm(
      req.params.eventId,
      req.user.id,
      validation.value,
    );
    if (!id) return badRequest(res, "Event not found", 404);
    return res.status(201).json({
      success: true,
      data: {
        id,
        event_id: req.params.eventId,
        fields: validation.value.fields,
      },
    });
  } catch (error) {
    reportError("Create registration form", error);
    if (error?.code === "ER_DUP_ENTRY") {
      return badRequest(
        res,
        "A registration form already exists for this event",
        409,
      );
    }
    return badRequest(res, "Internal server error", 500);
  }
};

export const updateRegistrationForm = async (req, res) => {
  try {
    if (!validId(req.params.eventId))
      return badRequest(res, "Invalid event id");
    const validation = validateForm(req.body ?? {});
    if (validation.error) return badRequest(res, validation.error);
    const result = await RegistrationForm.updateRegistrationForm(
      req.params.eventId,
      req.user.id,
      validation.value,
    );
    if (result.affectedRows === 0) {
      const existing = await RegistrationForm.getRegistrationForm(
        req.params.eventId,
        req.user.id,
      );
      if (!existing) return badRequest(res, "Registration form not found", 404);
    }
    return res
      .status(200)
      .json({ success: true, message: "Registration form updated" });
  } catch (error) {
    reportError("Update registration form", error);
    return badRequest(res, "Internal server error", 500);
  }
};

export const addRegistrationField = async (req, res) => {
  try {
    if (!validId(req.params.eventId))
      return badRequest(res, "Invalid event id");
    const normalized = normalizeField(req.body ?? {});
    if (normalized.error) return badRequest(res, normalized.error);
    const result = await RegistrationForm.mutateRegistrationFields(
      req.params.eventId,
      req.user.id,
      (fields) => {
        if (
          fields.some(
            (field) =>
              field.id === normalized.value.id ||
              field.name === normalized.value.name,
          )
        )
          return { kind: "duplicate" };
        return { kind: "updated", fields: [...fields, normalized.value] };
      },
    );
    if (result.kind === "not_found")
      return badRequest(res, "Registration form not found", 404);
    if (result.kind === "duplicate")
      return badRequest(res, "Field id or name already exists", 409);
    return res.status(201).json({ success: true, data: result.fields });
  } catch (error) {
    reportError("Add registration field", error);
    return badRequest(res, "Internal server error", 500);
  }
};

export const updateRegistrationField = async (req, res) => {
  try {
    const { eventId, fieldId } = req.params;
    if (!validId(eventId) || !validId(fieldId))
      return badRequest(res, "Invalid event or field id");
    const result = await RegistrationForm.mutateRegistrationFields(
      eventId,
      req.user.id,
      (fields) => {
        const index = fields.findIndex((field) => field.id === fieldId);
        if (index < 0) return { kind: "field_not_found" };
        const normalized = normalizeField({
          ...fields[index],
          ...req.body,
          id: fieldId,
        });
        if (normalized.error)
          return { kind: "invalid", error: normalized.error };
        if (
          fields.some(
            (field, current) =>
              current !== index &&
              (field.name === normalized.value.name ||
                field.id === normalized.value.id),
          )
        ) {
          return { kind: "duplicate" };
        }
        const next = [...fields];
        next[index] = normalized.value;
        return { kind: "updated", fields: next };
      },
    );
    if (result.kind === "not_found")
      return badRequest(res, "Registration form not found", 404);
    if (result.kind === "field_not_found")
      return badRequest(res, "Registration field not found", 404);
    if (result.kind === "invalid") return badRequest(res, result.error);
    if (result.kind === "duplicate")
      return badRequest(res, "Field name already exists", 409);
    return res.status(200).json({ success: true, data: result.fields });
  } catch (error) {
    reportError("Update registration field", error);
    return badRequest(res, "Internal server error", 500);
  }
};

export const removeRegistrationField = async (req, res) => {
  try {
    const { eventId, fieldId } = req.params;
    if (!validId(eventId) || !validId(fieldId))
      return badRequest(res, "Invalid event or field id");
    const result = await RegistrationForm.mutateRegistrationFields(
      eventId,
      req.user.id,
      (fields) => {
        const next = fields.filter((field) => field.id !== fieldId);
        if (next.length === fields.length) return { kind: "field_not_found" };
        return { kind: "updated", fields: next };
      },
    );
    if (result.kind === "not_found")
      return badRequest(res, "Registration form not found", 404);
    if (result.kind === "field_not_found")
      return badRequest(res, "Registration field not found", 404);
    return res.status(200).json({ success: true, data: result.fields });
  } catch (error) {
    reportError("Remove registration field", error);
    return badRequest(res, "Internal server error", 500);
  }
};
