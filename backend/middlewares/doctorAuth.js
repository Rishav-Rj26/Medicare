import jwt from 'jsonwebtoken';
import Doctor from '../models/Doctor.js';

const JWT_SECRET = process.env.JWT_SECRET;

export default async function doctorAuth(req,res,next) {
    
}