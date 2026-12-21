export async function GET() {
    try {
        const response = await fetch("https://storage.arztools.tech/tools/installers/pc/latest.yml");

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const ymlText = await response.text();

        const versionMatch = ymlText.match(/version:\s*([^\n]+)/);
        const dateMatch = ymlText.match(/releaseDate:\s*'([^']+)'/);

        const version = versionMatch ? versionMatch[1].trim() : "1.0.2";
        const releaseDate = dateMatch ? dateMatch[1] : "2025-04-02T00:00:00.000Z";

        return Response.json({
            version,
            releaseDate,
            success: true
        });
    } catch (error) {
        console.error("Ошибка при получении информации о лаунчере:", error);

        return Response.json({
            version: "1.0.2",
            releaseDate: "2025-04-02T00:00:00.000Z",
            success: false,
            error: error.message
        });
    }
}
