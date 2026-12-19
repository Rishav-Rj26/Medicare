import mongoose from "mongoose";
import dns from "node:dns";

export const connectDB = async () => {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
        throw new Error("MONGODB_URI is not set in the backend environment.");
    }

    const dnsServers = process.env.DNS_SERVERS
        ?.split(",")
        .map((server) => server.trim())
        .filter(Boolean);

    if (dnsServers?.length) {
        dns.setServers(dnsServers);
    }

    await mongoose.connect(mongoUri);
    console.log("DB CONNECTED");
}
