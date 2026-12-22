import { ImageResponse } from "next/og";
import { categories, pace, ugx } from "./course-design";
export function flyer(
  p: Record<string, any>,
  photo: Buffer,
  display: Buffer,
  sans: Buffer,
  headers: Record<string, string>,
) {
  const title = String(p.title).trim(),
    n = title.length;
  const size =
    n > 115 ? 34 : n > 80 ? 39 : n > 60 ? 46 : n > 40 ? 55 : n > 24 ? 63 : 76;
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#fff6e9",
        color: "#402927",
        fontFamily: "Inter",
      }}
    >
      <img
        width={600}
        height={630}
        src={"data:image/jpeg;base64," + photo.toString("base64")}
        style={{
          position: "absolute",
          left: 600,
          top: 0,
          width: 600,
          height: 630,
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 0,
          top: 0,
          width: 680,
          height: 630,
          borderTopRightRadius: 155,
          borderBottomRightRadius: 155,
          background: "#fff6e9",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 646,
          height: 630,
          padding: "40px 26px 42px 52px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 22,
            color: "#964438",
          }}
        >
          <span style={{ fontFamily: "Fraunces", fontSize: 49 }}>Ella</span>
          <span style={{ marginLeft: 24, letterSpacing: 3 }}>
            {categories[p.category].toUpperCase()}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flexGrow: 1,
            justifyContent: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: size,
              fontFamily: "Fraunces",
              lineHeight: 1.06,
              letterSpacing: -1.5,
              wordBreak: "break-word",
              maxHeight: 310,
              overflow: "hidden",
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontSize: 25,
              color: "#606a42",
            }}
          >
            {pace(p)} · {ugx(+p.price_ugx)}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingRight: 26,
          }}
        >
          <span
            style={{
              padding: "18px 30px",
              background: "#913e49",
              borderRadius: 99,
              color: "white",
              fontSize: 25,
            }}
          >
            {+p.price_ugx ? "Join the programme" : "Join for free"}
          </span>
          <span style={{ fontSize: 22 }}>ellalife.org</span>
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers,
      fonts: [
        { name: "Fraunces", data: new Uint8Array(display).buffer },
        { name: "Inter", data: new Uint8Array(sans).buffer },
      ],
    },
  );
}
