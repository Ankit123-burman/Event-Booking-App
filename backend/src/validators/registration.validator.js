const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const phonePattern = /^[+\d][\d\s().-]{5,29}$/;

const isValidDate = (value) => {
  if (typeof value !== "string" || !datePattern.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
  );
};

const isEmpty = (value) =>
  value == null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);

const validFieldValue = (field, value) => {
  switch (field.type) {
    case "text":
      return typeof value === "string" && value.length <= 5000;
    case "textarea":
      return typeof value === "string" && value.length <= 20000;
    case "email":
      return typeof value === "string" && emailPattern.test(value);
    case "phone":
      return typeof value === "string" && phonePattern.test(value);
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "date":
      return isValidDate(value);
    case "dropdown":
    case "radio":
      return typeof value === "string" && field.options.includes(value);
    case "checkbox":
      return (
        Array.isArray(value) &&
        value.every(
          (option) =>
            typeof option === "string" && field.options.includes(option),
        ) &&
        new Set(value).size === value.length
      );
    default:
      return false;
  }
};

export const validateRegistrationSubmission = (fields, body) => {
  const participant = body?.participant;
  if (
    !participant ||
    typeof participant !== "object" ||
    Array.isArray(participant)
  ) {
    return { error: "participant must contain name and email" };
  }
  if (
    typeof participant.name !== "string" ||
    !participant.name.trim() ||
    participant.name.trim().length > 255
  ) {
    return {
      error: "participant.name is required and must be 255 characters or fewer",
    };
  }
  if (
    typeof participant.email !== "string" ||
    !emailPattern.test(participant.email.trim())
  ) {
    return { error: "participant.email must be a valid email address" };
  }
  if (participant.phone != null && typeof participant.phone !== "string") {
    return { error: "participant.phone must be a valid phone number" };
  }
  const phone = participant.phone?.trim() || null;
  if (phone && !phonePattern.test(phone)) {
    return { error: "participant.phone must be a valid phone number" };
  }

  const answers = body.answers ?? {};
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    return {
      error: "answers must be an object keyed by registration field name",
    };
  }
  const knownNames = new Set(fields.map((field) => field.name));
  const unknownNames = Object.keys(answers).filter(
    (name) => !knownNames.has(name),
  );
  if (unknownNames.length) {
    return {
      error: "answers contain unknown fields",
      unknownFields: unknownNames,
    };
  }

  const normalizedAnswers = {};
  for (const field of fields) {
    const hasValue = Object.prototype.hasOwnProperty.call(answers, field.name);
    const value = hasValue ? answers[field.name] : undefined;
    if (!hasValue || isEmpty(value)) {
      if (field.required)
        return { error: `${field.label} is required`, field: field.name };
      continue;
    }
    if (!validFieldValue(field, value)) {
      return {
        error: `${field.label} has an invalid value`,
        field: field.name,
      };
    }
    normalizedAnswers[field.name] = value;
  }

  return {
    value: {
      participant: {
        name: participant.name.trim(),
        email: participant.email.trim().toLowerCase(),
        phone,
      },
      answers: normalizedAnswers,
    },
  };
};
