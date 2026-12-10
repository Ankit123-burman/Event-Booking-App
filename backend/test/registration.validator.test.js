import test from "node:test";
import assert from "node:assert/strict";
import { validateRegistrationSubmission } from "../src/validators/registration.validator.js";

const formFields = [
  { name: "organization", label: "Organization", type: "text", required: true },
  {
    name: "meal",
    label: "Meal",
    type: "dropdown",
    required: false,
    options: ["vegetarian", "standard"],
  },
  {
    name: "topics",
    label: "Topics",
    type: "checkbox",
    required: false,
    options: ["design", "engineering"],
  },
];

const participant = {
  name: "Alex Organizer",
  email: "ALEX@example.com",
  phone: "+1 555 123 4567",
};

test("normalizes participant data and accepts valid dynamic answers", () => {
  const result = validateRegistrationSubmission(formFields, {
    participant,
    answers: {
      organization: "Example Co",
      meal: "vegetarian",
      topics: ["design", "engineering"],
    },
  });

  assert.equal(result.error, undefined);
  assert.equal(result.value.participant.email, "alex@example.com");
  assert.deepEqual(result.value.answers.topics, ["design", "engineering"]);
});

test("rejects a missing required custom answer", () => {
  const result = validateRegistrationSubmission(formFields, {
    participant,
    answers: {},
  });

  assert.equal(result.field, "organization");
  assert.match(result.error, /required/);
});

test("rejects unknown answer keys", () => {
  const result = validateRegistrationSubmission(formFields, {
    participant,
    answers: { organization: "Example Co", unexpected: "value" },
  });

  assert.deepEqual(result.unknownFields, ["unexpected"]);
});

test("rejects option values not configured on the form", () => {
  const result = validateRegistrationSubmission(formFields, {
    participant,
    answers: { organization: "Example Co", meal: "gluten-free" },
  });

  assert.equal(result.field, "meal");
  assert.match(result.error, /invalid value/);
});

test("validates every supported custom field type", () => {
  const fields = [
    { name: "notes", label: "Notes", type: "textarea", required: true },
    {
      name: "contact_email",
      label: "Contact email",
      type: "email",
      required: true,
    },
    {
      name: "contact_phone",
      label: "Contact phone",
      type: "phone",
      required: true,
    },
    { name: "attendees", label: "Attendees", type: "number", required: true },
    {
      name: "session",
      label: "Session",
      type: "radio",
      required: true,
      options: ["morning", "afternoon"],
    },
    { name: "event_day", label: "Event day", type: "date", required: true },
  ];
  const result = validateRegistrationSubmission(fields, {
    participant,
    answers: {
      notes: "Accessibility requirements",
      contact_email: "contact@example.com",
      contact_phone: "+1 555 123 4567",
      attendees: 3,
      session: "morning",
      event_day: "2027-01-15",
    },
  });

  assert.equal(result.error, undefined);
  assert.equal(result.value.answers.attendees, 3);
  assert.equal(result.value.answers.event_day, "2027-01-15");
});
