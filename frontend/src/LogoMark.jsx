import logoImg from "./assets/logo.png";

export default function LogoMark({ size = 36 }) {
  return (
    <img
      src={logoImg}
      alt="CraveMatch logo"
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        display: "block",
      }}
    />
  );
}