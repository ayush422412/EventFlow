
import mongoose from "mongoose";
import dns from "node:dns";
import { setTimeout as sleep } from "node:timers/promises";

// Socket connections normally use Windows getaddrinfo, even after setServers().
export function atlasLookup(host, options, callback) {
    if (!host.endsWith(".mongodb.net")) return dns.lookup(host, options, callback);
    dns.resolve4(host, (error, addresses) => {
        if (error || !addresses.length) return dns.lookup(host, options, callback);
        if (options.all) return callback(null, addresses.map(address => ({ address, family: 4 })));
        callback(null, addresses[0], 4);
    });
}

function logServerErrors(error) {
    const errors = error.reason?.servers;
    if (!(errors instanceof Map)) return;
    let index = 0;
    for (const server of errors.values()) {
        index++;
        const details = new Set();
        let cause = server.error;
        for (let depth = 0; cause && depth < 5; depth++, cause = cause.cause) {
            for (const value of [cause.name, cause.code, cause.syscall]) {
                if (value && /^[a-z0-9_]+$/i.test(value)) details.add(value);
            }
            if (/timed out|timeout/i.test(cause.message)) details.add("timeout");
            if (/tls|ssl|certificate/i.test(cause.message)) details.add("TLS");
        }
        if (details.size) console.error("MongoDB server", index, ...details);
    }
}

const connectDatabase = async () => {
    const uri = process.env.MONGO_URI?.trim();
    if (!uri) {
        console.error("Missing MONGO_URI. Set it in Backend/.env or the service environment.");
        process.exit(1);
    }
    const localAtlas = process.platform === "win32" && process.env.NODE_ENV !== "production"
        && /^mongodb\+srv:\/\/(?:[^/]*@)?[\w-]+\.[\w-]+\.mongodb\.net(?:[/?]|$)/i.test(uri);
    const options = {};
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            await mongoose.connect(uri, options);
            console.log("MongoDB connected successfully");
            return;
        } catch (error) {
            const dnsFailure = ["querySrv", "queryTxt", "getaddrinfo"].includes(error.syscall);
            if (dnsFailure && ["ECONNREFUSED", "ETIMEOUT", "EAI_AGAIN", "ESERVFAIL"].includes(error.code) && attempt < 3) {
                if (localAtlas && attempt === 1 && error.syscall !== "getaddrinfo"
                    && process.env.MONGO_DNS_FALLBACK !== "false") {
                    // Keep SRV polling on the same resolver for this Node process.
                    dns.setServers(["1.1.1.1", "8.8.8.8"]);
                    options.lookup = atlasLookup;
                    options.family = 4;
                    console.warn("Atlas DNS lookup failed. Retrying with Cloudflare and Google DNS.");
                } else {
                    console.warn("MongoDB DNS lookup failed. Retrying...", error.code);
                }
                await sleep(attempt * 1500);
                continue;
            }
            logServerErrors(error);
            const hint = dnsFailure ? "Check the Atlas hostname and DNS access for SRV/TXT records."
                : error.code === 18 || /authentication failed|bad auth/i.test(error.message) ? "Check the database user, password encoding and authSource."
                : error.name === "MongooseServerSelectionError" ? "Check cluster availability, outbound network access and Atlas IP access list."
                : "Check the MongoDB URI and options.";
            console.error("MongoDB connection failed:", error.name, error.syscall ?? "", error.code ?? "", hint);
            process.exit(1);
        }
    }
};

export default connectDatabase;
