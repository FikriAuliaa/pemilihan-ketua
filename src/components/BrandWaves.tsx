/** Elemen ombak dari identitas visual ITS TV, di pojok kiri atas dan kanan bawah. */
export default function BrandWaves() {
  return (
    <>
      <svg
        aria-hidden
        className="pointer-events-none absolute -left-24 -top-24 size-[520px] text-white/60"
        viewBox="0 0 600 600"
        fill="none"
      >
        <path
          d="M-40 460C10 430 150 320 110 150C70 -20 190 -90 310 -40C410 0 430 140 380 230C380 230 310 90 190 150C70 210 120 420 260 210C260 210 270 460 30 480C0 482 -20 475 -40 460Z"
          fill="currentColor"
        />
      </svg>
      <svg
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-24 size-[620px] text-royal/15"
        viewBox="0 0 600 600"
        fill="none"
      >
        <path
          d="M620 140C550 150 410 190 390 360C370 530 240 590 120 530C20 480 20 340 90 250C90 250 140 390 260 350C380 310 360 100 180 280C180 280 240 40 490 90C540 100 580 120 620 140Z"
          fill="currentColor"
        />
      </svg>
    </>
  );
}
