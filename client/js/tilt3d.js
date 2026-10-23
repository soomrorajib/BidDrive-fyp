/* ============================================================
   BidDrive — tilt3d.js
   Mouse-tracked 3D tilt for any element with class "tilt-3d".
   Uses event delegation on document so it keeps working after
   auction cards get re-rendered (innerHTML replaced) by
   auctions.js — no re-initialization needed per render.
============================================================ */

const TILT_MAX_DEG = 10;
const TILT_LIFT_PX = 10;

function applyTilt(card, clientX, clientY) {
  const rect = card.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const cx = rect.width / 2;
  const cy = rect.height / 2;

  const rotateX = ((cy - y) / cy) * TILT_MAX_DEG;
  const rotateY = ((x - cx) / cx) * TILT_MAX_DEG;

  card.classList.add('tilting');
  card.style.transform =
    `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-${TILT_LIFT_PX}px)`;
}

function resetTilt(card) {
  card.classList.remove('tilting');
  card.style.transform = '';
}

document.addEventListener('mousemove', (e) => {
  const card = e.target.closest('.tilt-3d');
  if (!card) return;
  applyTilt(card, e.clientX, e.clientY);
});

document.addEventListener('mouseout', (e) => {
  const card = e.target.closest('.tilt-3d');
  if (!card) return;
  // Only reset when the cursor actually leaves the card, not when moving
  // between child elements inside it (which also fire mouseout).
  if (card.contains(e.relatedTarget)) return;
  resetTilt(card);
});
