// Everything the eye sees: the neon arena at night, two fighters drawn
// from code in their poses, the health bars, the round clock and the
// banners. One canvas, no images, no network.

import { FIGHTERS, PALETTE, STAGE } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
    canvas.width = Math.round(STAGE.width * scale);
    canvas.height = Math.round(STAGE.height * scale);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawSkyline() {
    const g = ctx.createLinearGradient(0, 0, 0, STAGE.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    // Moon and a few stars.
    ctx.fillStyle = '#ffeecf';
    ctx.beginPath();
    ctx.arc(830, 74, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,238,207,0.35)';
    ctx.beginPath();
    ctx.arc(818, 66, 30, 0, Math.PI * 2);
    ctx.fill();
    // Far towers, then near towers, windows lit at random-looking spots.
    drawTowers(0.55, PALETTE.buildingFar, 46, 150, 7);
    drawTowers(0.8, PALETTE.buildingNear, 70, 230, 11);
    // Searchlights sweeping the sky.
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#ffffff';
    for (const [bx, tilt] of [[180, 0.35], [760, -0.3]]) {
      ctx.beginPath();
      ctx.moveTo(bx, 400);
      ctx.lineTo(bx + tilt * 260, 40);
      ctx.lineTo(bx + tilt * 260 + 46, 40);
      ctx.lineTo(bx + 30, 400);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTowers(base, color, minH, maxH, count) {
    ctx.fillStyle = color;
    const w = STAGE.width / count;
    for (let i = 0; i < count; i += 1) {
      const h = minH + ((i * 53 + 31) % 97) / 97 * (maxH - minH);
      const x = i * w + 4;
      const top = STAGE.groundY - 120 - h * base;
      ctx.fillRect(x, top, w - 8, STAGE.groundY - 120 - top + 130);
      // Rooftop beacon on every third tower.
      if (i % 3 === 0) {
        ctx.fillStyle = '#ff5347';
        ctx.fillRect(x + w / 2 - 2, top - 6, 4, 6);
        ctx.fillStyle = color;
      }
      // Lit windows: a fixed pseudo-random pattern from the index.
      for (let wy = 0; wy < 6; wy += 1) {
        for (let wx = 0; wx < 3; wx += 1) {
          if ((i * 7 + wy * 3 + wx * 5) % 4 === 0) {
            ctx.fillStyle = PALETTE.windowLit;
            ctx.fillRect(x + 8 + wx * 14, top + 12 + wy * 16, 7, 9);
            ctx.fillStyle = color;
          }
        }
      }
    }
  }

  function drawCrowd() {
    // A dark crowd bobbing behind the ring, heads and raised arms.
    ctx.fillStyle = PALETTE.crowd;
    for (let i = 0; i < 46; i += 1) {
      const x = 14 + i * 21;
      const bob = Math.sin(i * 1.7) * 3;
      const y = STAGE.groundY - 118 + bob;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 9, y + 8, 18, 26);
      if (i % 5 === 0) {
        ctx.fillRect(x + 6, y - 16, 4, 22);
      }
    }
    ctx.fillStyle = 'rgba(13,10,26,0.55)';
    ctx.fillRect(0, STAGE.groundY - 96, STAGE.width, 10);
  }

  function drawRing() {
    // The mat and its glowing edge, with a centre emblem.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, STAGE.groundY, STAGE.width, STAGE.height - STAGE.groundY);
    ctx.fillStyle = PALETTE.mat;
    ctx.fillRect(60, STAGE.groundY, STAGE.width - 120, STAGE.height - STAGE.groundY);
    ctx.strokeStyle = PALETTE.matEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(60, STAGE.groundY + 2, STAGE.width - 120, 12);
    ctx.strokeStyle = PALETTE.floorLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(STAGE.width / 2, STAGE.groundY + 14);
    ctx.lineTo(STAGE.width / 2, STAGE.height);
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(STAGE.width / 2, STAGE.groundY + 44, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /** One fighter, drawn from code: gi, belt, headband, hair, and limbs
      posed by state — guard, punch, kick, block, hit recoil, down. */
  function drawFighter(f) {
    const def = f.def;
    const stocky = def.build === 'stocky';
    const w = stocky ? 62 : 52;
    const legH = 52;
    const torsoH = stocky ? 58 : 62;
    const ground = f.y;
    ctx.save();
    ctx.translate(f.x, ground);
    if (f.state === 'down') {
      // Lying flat, knocked out.
      ctx.rotate(f.facing * Math.PI / 2 * 0.94);
      ctx.translate(0, 4);
    } else {
      ctx.scale(f.facing, 1);
    }
    // Shadow.
    if (f.state !== 'down') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const bob = f.state === 'idle' ? Math.sin(f.stateT * 3) * 2 : 0;
    const lean = f.state === 'kick' ? -0.22 : f.state === 'hit' ? 0.18 : f.state === 'punch' ? 0.1 : 0;
    ctx.translate(0, -bob);
    ctx.rotate(lean);

    // Legs: walk cycle, jump tuck, kick extension.
    ctx.strokeStyle = def.giDark;
    ctx.lineWidth = stocky ? 13 : 11;
    ctx.lineCap = 'round';
    const phase = f.walkPhase;
    if (f.state === 'kick') {
      legLine(-8, 0, -16, legH * 0.4);
      legLine(4, 0, 66, legH * 0.55);
    } else if (!f.onGround) {
      legLine(-8, 0, -18, legH * 0.55);
      legLine(6, 0, 16, legH * 0.5);
    } else if (f.state === 'walk') {
      legLine(-8, 0, -8 + Math.sin(phase) * 14, legH);
      legLine(6, 0, 6 - Math.sin(phase) * 14, legH);
    } else {
      legLine(-8, 0, -14, legH);
      legLine(6, 0, 12, legH);
    }

    // Torso: gi top with trim and belt.
    ctx.fillStyle = def.gi;
    roundRect(-w / 2, -legH - torsoH, w, torsoH + 6, 9);
    ctx.fill();
    ctx.fillStyle = def.trim;
    ctx.fillRect(-w / 2, -legH - torsoH + 8, 5, torsoH - 8);
    ctx.fillStyle = def.belt;
    ctx.fillRect(-w / 2 - 2, -legH - 8, w + 4, 9);

    // Arms by pose.
    ctx.strokeStyle = def.gi;
    ctx.lineWidth = 11;
    if (f.state === 'punch') {
      const ext = punchExtension(f);
      armLine(-6, -legH - torsoH + 14, 26 + ext, -legH - torsoH + 22);
      armLine(4, -legH - torsoH + 30, 2, -legH - torsoH + 44);
    } else if (f.state === 'block') {
      armLine(-6, -legH - torsoH + 14, 26, -legH - torsoH + 26);
      armLine(4, -legH - torsoH + 30, 24, -legH - torsoH + 40);
    } else if (f.state === 'kick') {
      armLine(-6, -legH - torsoH + 14, -16, -legH - torsoH + 26);
      armLine(4, -legH - torsoH + 30, 12, -legH - torsoH + 48);
    } else {
      // Guard: both fists up.
      armLine(-6, -legH - torsoH + 14, 18, -legH - torsoH - 2);
      armLine(4, -legH - torsoH + 30, 16, -legH - torsoH + 12);
    }
    // Fists at the end of each arm, placed per pose.
    ctx.fillStyle = PALETTE.skin;
    const fists =
      f.state === 'punch'
        ? [[26 + punchExtension(f), -legH - torsoH + 22], [2, -legH - torsoH + 44]]
        : f.state === 'block'
          ? [[26, -legH - torsoH + 26], [24, -legH - torsoH + 40]]
          : f.state === 'kick'
            ? [[-16, -legH - torsoH + 26], [12, -legH - torsoH + 48]]
            : [[18, -legH - torsoH - 2], [16, -legH - torsoH + 12]];
    for (const [fx, fy] of fists) {
      ctx.beginPath();
      ctx.arc(fx, fy, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head, headband and hair.
    const headY = -legH - torsoH - 16;
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.arc(2, headY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.band;
    ctx.fillRect(-13, headY - 10, 30, 7);
    ctx.fillRect(-16, headY - 8, 5, 14);
    if (def.hair === 'spiky') {
      ctx.fillStyle = PALETTE.hairDark;
      ctx.beginPath();
      ctx.moveTo(-12, headY - 8);
      ctx.lineTo(-4, headY - 24);
      ctx.lineTo(2, headY - 10);
      ctx.lineTo(9, headY - 22);
      ctx.lineTo(14, headY - 8);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.hairDark;
      ctx.beginPath();
      ctx.arc(0, headY - 6, 14, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-16, headY - 4, 6, 26);
    }
    ctx.restore();

    function legLine(x1, y1, x2, y2) {
      ctx.beginPath();
      ctx.moveTo(x1, -y1);
      ctx.lineTo(x2, -y2);
      ctx.stroke();
    }
    function armLine(x1, y1, x2, y2) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  function punchExtension(f) {
    if (!f.attack) return 0;
    const m = f.attack.move;
    const t = f.attack.t;
    if (t < m.startup) return (t / m.startup) * 10;
    if (t < m.startup + m.active) return 30;
    return Math.max(0, 30 - ((t - m.startup - m.active) / m.recover) * 30);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawHud(world, screen) {
    const [a, b] = world.fighters;
    ctx.textBaseline = 'alphabetic';
    // Health bars.
    bar(36, 26, 380, 22, a.hp / 100, false, a.def.gi);
    bar(STAGE.width - 416, 26, 380, 22, b.hp / 100, true, b.def.gi);
    // Names and round pips.
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 19px ' + 'system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(FIGHTERS[0].name, 36, 72);
    ctx.textAlign = 'right';
    ctx.fillText(FIGHTERS[1].name, STAGE.width - 36, 72);
    pips(36, 80, a.wins);
    pips(STAGE.width - 36, 80, b.wins, true);
    // Round clock.
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 34px ' + 'system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(world.timeLeft)), STAGE.width / 2, 56);
    ctx.font = '700 13px ' + 'system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`ROUND ${world.round}`, STAGE.width / 2, 76);
    // Banner: intro, FIGHT!, K.O., winner.
    if (world.banner && (world.phase === PHASE_INTRO || world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END || world.phase === PHASE_FIGHT)) {
      const big = world.phase === PHASE_INTRO || world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END;
      const showFor = world.phase === PHASE_FIGHT ? world.phaseT < 0.7 : true;
      if (showFor) {
        ctx.save();
        ctx.globalAlpha = big ? 1 : Math.max(0, 1 - world.phaseT);
        ctx.fillStyle = world.phase === PHASE_MATCH_END || world.phase === PHASE_ROUND_END ? PALETTE.gold : PALETTE.text;
        ctx.font = `900 ${big ? 64 : 44}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 18;
        ctx.fillText(world.banner, STAGE.width / 2, 218);
        ctx.shadowBlur = 0;
        if (world.bannerSub) {
          ctx.fillStyle = PALETTE.text;
          ctx.font = '800 30px system-ui, sans-serif';
          ctx.fillText(world.bannerSub, STAGE.width / 2, 262);
        }
        ctx.restore();
      }
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10,6,24,0.6)';
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '900 52px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', STAGE.width / 2, 270);
    }
    function bar(x, y, w, h, frac, flip, color) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(x - 3, y - 3, w + 6, h + 6, 6);
      ctx.fill();
      ctx.fillStyle = '#3a2b5c';
      roundRect(x, y, w, h, 4);
      ctx.fill();
      const fw = Math.max(0, w * frac);
      ctx.fillStyle = frac > 0.3 ? PALETTE.hpFull : PALETTE.hpLow;
      if (flip) {
        roundRect(x + w - fw, y, fw, h, 4);
      } else {
        roundRect(x, y, fw, h, 4);
      }
      ctx.fill();
      void color;
    }
    function pips(x, y, wins, right) {
      for (let i = 0; i < 2; i += 1) {
        ctx.beginPath();
        ctx.arc(x + (right ? -i * 20 : i * 20), y, 6, 0, Math.PI * 2);
        ctx.fillStyle = i < wins ? PALETTE.gold : 'rgba(255,255,255,0.25)';
        ctx.fill();
      }
    }
  }

  function drawSparks(world) {
    for (const s of world.sparks) {
      const a = 1 - s.t / s.life;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.spark;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x - s.size * 2.4, s.y);
      ctx.lineTo(s.x + s.size * 2.4, s.y);
      ctx.moveTo(s.x, s.y - s.size * 2.4);
      ctx.lineTo(s.x, s.y + s.size * 2.4);
      ctx.stroke();
      ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.font = '800 20px system-ui, sans-serif';
    for (const f of world.floats) {
      ctx.save();
      ctx.globalAlpha = 1 - f.t / f.life;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - f.t * 46);
      ctx.restore();
    }
  }

  function drawTitle(world) {
    drawSkyline();
    drawCrowd();
    drawRing();
    const [a, b] = world.fighters;
    drawFighter(a);
    drawFighter(b);
    ctx.fillStyle = 'rgba(10,6,24,0.45)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(255,46,77,0.7)';
    ctx.shadowBlur = 26;
    ctx.fillText('CRIMSON', STAGE.width / 2, 168);
    ctx.shadowColor = 'rgba(46,168,255,0.7)';
    ctx.fillText('CLASH', STAGE.width / 2, 248);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('CRIMSON  vs  AZURE', STAGE.width / 2, 292);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('Two fighters. One keyboard. Best of three.', STAGE.width / 2, 336);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick', STAGE.width / 2, 392);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K punch · L kick', STAGE.width / 2, 420);
    ctx.fillStyle = Math.floor(performance.now() / 500) % 2 === 0 ? PALETTE.text : PALETTE.muted;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER TO FIGHT', STAGE.width / 2, 474);
  }

  function draw(world, screen) {
    const scale = Math.min(canvas.width / STAGE.width, canvas.height / STAGE.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, STAGE.width, STAGE.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(world);
      return;
    }
    const shakeX = world.shake > 0 ? (world.random() - 0.5) * world.shake : 0;
    const shakeY = world.shake > 0 ? (world.random() - 0.5) * world.shake : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawSkyline();
    drawCrowd();
    drawRing();
    for (const f of world.fighters) drawFighter(f);
    drawSparks(world);
    ctx.restore();
    drawHud(world, screen);
    if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(10,6,24,0.35)';
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText('Press Enter for a rematch', STAGE.width / 2, 316);
    }
  }

  return { draw, resize };
}
