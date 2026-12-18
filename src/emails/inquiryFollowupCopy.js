function firstName(value) {
  const text = String(value || "").trim();
  if (!text) return "there";
  const first = text.split(/\s+/)[0];
  return first.charAt(0).toLocaleUpperCase("en-AU") + first.slice(1);
}

export function inquiryFollowupLetter({
  senderName,
  clinicName,
  suburb,
  siteUrl,
}) {
  const name = firstName(senderName);
  const clinic = String(clinicName || "").trim() || "the clinic";
  const place = String(suburb || "").trim() || "Melbourne";
  const url = String(siteUrl || "https://alliedrooms.com.au").replace(/\/$/, "");
  const urlLabel = url.replace(/^https:\/\//, "");

  const paragraphs = [
    `Thanks so much for using AlliedRooms to enquire about the room at ${clinic} in ${place}—I really appreciate you giving the platform a try.`,
    "Just two quick things if you have a spare minute:",
    `Did ${clinic} get back to you?`,
    "How did you find using the website? Were there any features or tools that you thought could be useful in your search for a room, or more generally as a solo practitioner?",
    "I'm actively building out AlliedRooms based on what Melbourne practitioners actually need, so even a quick one-liner helps a lot.",
    "Thanks again for your time and for supporting AlliedRooms—I really appreciate it.",
  ];

  const subject = `Quick check-in on your room enquiry at ${clinic} (${place})`;

  const text = [
    `Hi ${name},`,
    "",
    ...paragraphs,
    "",
    "Titus",
    "AlliedRooms",
    urlLabel,
  ].join("\n");

  return { name, clinic, place, url, urlLabel, paragraphs, subject, text };
}
