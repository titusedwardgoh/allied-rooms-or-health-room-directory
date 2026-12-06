export function outreachLetter({ clinicName, suburb, siteUrl }) {
  const name = String(clinicName || "there").trim() || "there";
  const place = String(suburb || "Melbourne").trim() || "Melbourne";
  const url = String(siteUrl || "https://alliedrooms.com.au").replace(/\/$/, "");

  const paragraphs = [
    "I run AlliedRooms—we're a Melbourne platform connecting local allied health practice owners with practitioners looking for sessional room space.",
    `We're currently updating active listings in ${place} for practitioners searching for space in the area.`,
    "If your practice has an empty room available on specific days, you can list it on our directory (no booking fees or commissions—practitioners contact you directly):",
  ];

  const screenshotCaption =
    "Here is how active listings look on our local search hub:";

  const afterImage = [
    "If you are short on time, I can put a quick draft listing together for your review—just send me some info and photos.",
    "Hope this is helpful!",
  ];

  const text = [
    `Hi ${name},`,
    "",
    ...paragraphs,
    "",
    url.replace(/^https:\/\//, ""),
    "",
    ...afterImage,
    "",
    "Regards,",
    "Titus | Founder AlliedRooms",
  ].join("\n");

  return { name, place, url, paragraphs, screenshotCaption, afterImage, text };
}
