import puppeteer from "puppeteer";
import { authenticator } from "otplib";
import "dotenv/config";

(async () => {
    const browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"]
    });

    const page = await browser.newPage();
    await page.goto("https://arizonarp.logsparser.info/login", {
        waitUntil: "networkidle2"
    });

    await page.type("#name", process.env.ARIZONA_LOGIN);
    await page.type("#password", process.env.ARIZONA_PASS);

    await Promise.all([
        page.click("button[type=\"submit\"]"),
        page.waitForNavigation({ waitUntil: "networkidle2" })
    ]);

    if (page.url().includes("/authenticator")) {
        const twoFactorCode = authenticator.generate(process.env.ARIZONA_TOTP);
        await page.type("input[name=\"code\"]", twoFactorCode);

        await Promise.all([
            page.click("button[type=\"submit\"]"),
            page.waitForNavigation({ waitUntil: "networkidle2" })
        ]);
    } else {
        console.log("Дон не принял извенений");
    }

    const cookies = await browser.cookies();
    const sessionCookie = cookies.find(cookie => cookie.name === "arizonarp_session");
    const session = `${sessionCookie.name}=${sessionCookie.value}`;

    console.log(session);

    await browser.close();
})();
