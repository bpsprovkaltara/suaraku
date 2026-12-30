/** Letak cahaya pada `air-0-sedang.webp`, dalam persen lebar dan tinggi gambar. */
const VOICE = { left: "50%", top: "65.4%" };
const OTHERS = [
  { left: "17.4%", top: "48.3%", animationDelay: "0s" },
  { left: "82.4%", top: "44.8%", animationDelay: "-3s" },
  { left: "18.3%", top: "85.4%", animationDelay: "-6s" },
  { left: "82%", top: "82.6%", animationDelay: "-8s" },
];

/** Gerak ringan di atas gambar diam untuk komputer yang tidak menjalankan adegan 3D: riak cahaya menyebar dan suara berdenyut. Gayanya di `login-motion.css`. */
export function LoginRipples() {
  return (
    <>
      <div aria-hidden className="login-ripples login-ripples-light">
        <div>
          {["0s", "-3s", "-6s"].map((animationDelay) => (
            <span key={animationDelay} className="ripple" style={{ ...VOICE, animationDelay }} />
          ))}
        </div>
      </div>
      <div aria-hidden className="login-ripples">
        <div>
          <span className="glow glow-main" style={VOICE} />
          {OTHERS.map((style) => (
            <span key={style.left} className="glow" style={style} />
          ))}
        </div>
      </div>
    </>
  );
}
