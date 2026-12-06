import { Body, Container, Head, Html, Img, Link, Text } from "@react-email/components";
import { outreachLetter } from "@/emails/outreachCopy";

export default function OutreachEmail({
  clinicName,
  suburb,
  siteUrl,
  hasScreenshot = false,
}) {
  const { name, url, paragraphs, screenshotCaption, afterImage } = outreachLetter({
    clinicName,
    suburb,
    siteUrl,
  });

  const bodyStyle = {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: "14px",
    lineHeight: "1.5",
    color: "#1c1917",
    backgroundColor: "#ffffff",
    margin: "0",
    padding: "0",
  };

  const textStyle = {
    margin: "0 0 16px 0",
    fontSize: "14px",
    lineHeight: "1.5",
    color: "#1c1917",
  };

  return (
    <Html>
      <Head />
      <Body style={bodyStyle}>
        <Container style={{ padding: "20px", maxWidth: "720px" }}>
          <Text style={textStyle}>Hi {name},</Text>

          {paragraphs.map((paragraph, index) => (
            <Text key={index} style={textStyle}>
              {paragraph}
            </Text>
          ))}

          <Text style={{ ...textStyle, margin: "18px 0" }}>
            <Link
              href={url}
              style={{
                color: "#0f4c45",
                textDecoration: "underline",
                fontWeight: "500",
              }}
            >
              {url.replace(/^https:\/\//, "")}
            </Link>
          </Text>

          {hasScreenshot ? (
            <div style={{ margin: "20px 0" }}>
              <Text style={textStyle}>{screenshotCaption}</Text>
              <Img
                src="cid:screenshot"
                alt="AlliedRooms search preview"
                width="680"
                style={{
                  border: "1px solid #e7e5e4",
                  borderRadius: "8px",
                  display: "block",
                  maxWidth: "100%",
                  width: "680px",
                  height: "auto",
                }}
              />
            </div>
          ) : null}

          {afterImage.map((paragraph, index) => (
            <Text key={index} style={textStyle}>
              {paragraph}
            </Text>
          ))}

          <Text style={{ ...textStyle, marginTop: "24px" }}>
            Regards,
            <br />
            <strong>Titus | Founder AlliedRooms</strong>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
