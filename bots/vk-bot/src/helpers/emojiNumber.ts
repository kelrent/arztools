export default function emojiNumber(numeric: string | number) {
    const map: Record<string, string> = {
        "0": "0️⃣",
        "1": "1️⃣",
        "2": "2️⃣",
        "3": "3️⃣",
        "4": "4️⃣",
        "5": "5️⃣",
        "6": "6️⃣",
        "7": "7️⃣",
        "8": "8️⃣",
        "9": "9️⃣"
    };

    return String(numeric).split("").map(d => map[d] ?? d).join("");
};
