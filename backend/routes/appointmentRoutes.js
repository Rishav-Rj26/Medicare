import express from "express";
import {
  cancelAppointment,
  completeAppointment,
  confirmAppointmentPayment,
  createAppointment,
  getDoctorAppointments,
  getMyAppointments,
  rescheduleAppointment,
  updateAppointment,
} from "../controllers/appointmentController.js";
import clerkAuth from "../middlewares/clerkAuth.js";

const appointmentRouter = express.Router();

appointmentRouter.post("/", clerkAuth, createAppointment);
appointmentRouter.get("/me", clerkAuth, getMyAppointments);
appointmentRouter.get("/confirm", confirmAppointmentPayment);
appointmentRouter.get("/doctor/:doctorId", getDoctorAppointments);
appointmentRouter.put("/:id", updateAppointment);
appointmentRouter.patch("/:id/cancel", cancelAppointment);
appointmentRouter.patch("/:id/complete", completeAppointment);
appointmentRouter.patch("/:id/reschedule", rescheduleAppointment);

export default appointmentRouter;
