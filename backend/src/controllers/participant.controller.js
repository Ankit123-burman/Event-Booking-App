import * as Booking from "../models/booking.model.js";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const isValidDate = (value) => {
  if (typeof value !== "string" || !datePattern.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
  );
};
const logFailure = (operation, error) =>
  console.error(`${operation} failed:`, error?.code || "UNKNOWN_ERROR");

const readFilters = (req) => {
  const { eventId } = req.params;
  const { search, category_id: categoryId, from, to } = req.query;
  if (!uuidPattern.test(eventId)) return { error: "Invalid event id" };
  if (
    categoryId &&
    (typeof categoryId !== "string" || !uuidPattern.test(categoryId))
  ) {
    return { error: "category_id must be a UUID" };
  }
  if (from && !isValidDate(from)) {
    return { error: "from must use YYYY-MM-DD" };
  }
  if (to && !isValidDate(to)) {
    return { error: "to must use YYYY-MM-DD" };
  }
  if (from && to && from > to) return { error: "from must be on or before to" };
  if (search != null && (typeof search !== "string" || search.length > 100)) {
    return { error: "search must be at most 100 characters" };
  }
  const page = req.query.page == null ? 1 : Number(req.query.page);
  const limit = req.query.limit == null ? 50 : Number(req.query.limit);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    !Number.isSafeInteger((page - 1) * limit)
  ) {
    return {
      error: "page must be positive and limit must be between 1 and 100",
    };
  }
  return {
    value: {
      eventId,
      organizerId: req.user.id,
      search: search?.trim() || null,
      categoryId: categoryId || null,
      from: from || null,
      to: to || null,
      page,
      limit,
      offset: (page - 1) * limit,
    },
  };
};

const participantData = (booking) => ({
  id: booking.id,
  ticket_category_id: booking.ticket_category_id,
  ticket_category_name: booking.ticket_category_name,
  participant: booking.form_data.participant,
  answers: booking.form_data.answers,
  created_at: booking.created_at,
});

const csvCell = (value) => {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};

const makeCsv = (bookings) => {
  const rows = [
    [
      "registration_id",
      "name",
      "email",
      "phone",
      "ticket_category",
      "registered_at",
      "answers",
    ],
  ];
  for (const booking of bookings) {
    const participant = booking.form_data.participant ?? {};
    rows.push([
      booking.id,
      participant.name,
      participant.email,
      participant.phone,
      booking.ticket_category_name,
      booking.created_at instanceof Date
        ? booking.created_at.toISOString()
        : booking.created_at,
      JSON.stringify(booking.form_data.answers ?? {}),
    ]);
  }
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
};

export const getEventParticipants = async (req, res) => {
  try {
    const filters = readFilters(req);
    if (filters.error)
      return res.status(400).json({ success: false, message: filters.error });
    const result = await Booking.getParticipants(filters.value);
    return res.status(200).json({
      success: true,
      total: result.total,
      page: filters.value.page,
      limit: filters.value.limit,
      data: result.data.map(participantData),
    });
  } catch (error) {
    logFailure("Get participants", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const getEventParticipant = async (req, res) => {
  try {
    const { eventId, bookingId } = req.params;
    if (!uuidPattern.test(eventId) || !uuidPattern.test(bookingId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid event or registration id" });
    }
    const booking = await Booking.getParticipant(
      eventId,
      req.user.id,
      bookingId,
    );
    if (!booking)
      return res
        .status(404)
        .json({ success: false, message: "Participant not found" });
    return res
      .status(200)
      .json({ success: true, data: participantData(booking) });
  } catch (error) {
    logFailure("Get participant", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const exportEventParticipants = async (req, res) => {
  try {
    const filters = readFilters(req);
    if (filters.error)
      return res.status(400).json({ success: false, message: filters.error });
    const bookings = await Booking.getParticipantsForExport(filters.value);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filters.value.eventId}-participants.csv"`,
    );
    return res.status(200).send(makeCsv(bookings));
  } catch (error) {
    logFailure("Export participants", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};
