export default function organizerOnly(req, res, next) {
  if (req.user?.role !== "organizer" || !req.user?.id) {
    return res.status(403).json({
      success: false,
      message: "Organizer access required",
    });
  }
  return next();
}
