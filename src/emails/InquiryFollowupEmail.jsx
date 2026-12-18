import { Body, Container, Head, Html, Link, Text } from "@react-email/components";
import { inquiryFollowupLetter } from "@/emails/inquiryFollowupCopy";

export default function InquiryFollowupEmail({
  senderName,
  clinicName,
  suburb,
  siteUrl,
}) {
  const { name, paragraphs, url, urlLabel } = inquiryFollowupLetter({
    senderName,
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

  const signOffStyle = {
    ...textStyle,
    marginTop: "24px",
    marginBottom: "0",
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

          <Text style={signOffStyle}>
            Titus
            <br />
            AlliedRooms
            <br />
            <Link
              href={url}
              style={{
                color: "#0f4c45",
                textDecoration: "underline",
                fontWeight: "500",
              }}
            >
              {urlLabel}
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
