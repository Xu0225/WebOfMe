import Image from "next/image";

export function IdentityCard({ name = "徐", city, avatarAssetId }: { name?: string; city?: string | null; avatarAssetId?: string | null }) {
  const initials = name.trim().slice(0, 2).toUpperCase() || "XU";
  return (
    <div className="identity-card" aria-label="个人视觉名片">
      <div className="card-grid" aria-hidden="true" /><div className="orbit orbit-one" aria-hidden="true" /><div className="orbit orbit-two" aria-hidden="true" />
      <div className={`identity-avatar${avatarAssetId ? " has-image" : ""}`}>{avatarAssetId ? <Image src={`/api/media/${avatarAssetId}`} alt={`${name}的头像`} width={248} height={248} unoptimized priority/> : initials}</div>
      <div className="identity-top"><span>PROFILE / 001</span><span>ONLINE</span></div>
      <div className="coordinate">{city || "PERSONAL SPACE"}<br />ALWAYS EVOLVING</div>
    </div>
  );
}
