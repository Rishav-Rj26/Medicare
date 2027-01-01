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
import doctorAuth from "../middlewares/doctorAuth.js";
import doctorOrPatientAuth from "../middlewares/doctorOrPatientAuth.js";

const appointmentRouter = express.Router();

appointmentRouter.post("/", clerkAuth, createAppointment);
appointmentRouter.get("/me", clerkAuth, getMyAppointments);
appointmentRouter.get("/confirm", clerkAuth, confirmAppointmentPayment);
appointmentRouter.get("/doctor/:doctorId", doctorAuth, getDoctorAppointments);
appointmentRouter.put("/:id", doctorAuth, updateAppointment);
appointmentRouter.patch("/:id/cancel", doctorOrPatientAuth, cancelAppointment);
appointmentRouter.patch("/:id/complete", doctorAuth, completeAppointment);
appointmentRouter.patch("/:id/reschedule", doctorAuth, rescheduleAppointment);

export default appointmentRouter;
