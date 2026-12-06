export default function LogoMark({ size = 38, className = '', style = {} }) {
  return (
    <img
      src="/cravematchlogo.png"
      alt="CraveMatch Logo"
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '10px',
        objectFit: 'cover',
        display: 'block',
        mixBlendMode: 'multiply',
        ...style,
      }}
    />
  );
}