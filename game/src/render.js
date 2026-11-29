// Every pixel: the forge stage, the two fighters, the HUD, sparks, banners and the
// menu / result screens. All art is drawn in code — no image files, nothing to load.
import { COLORS, FIGHTER_SCALE, GROUND_Y, MAX_HP, MAX_METER, VIEW } from './config.js';
import { SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_MENU, SCREEN_PAUSED, SCREEN_ROUND_END } from './world.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  let frame = 0;
  const ghost = { p1: MAX_HP, p2: MAX_HP };
  const pop = { p1: { n: 0, t: 0 }, p2: { n: 0, t: 0 } };
  const embers = [];

  function resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
    canvas.style.left = `${Math.floor((window.innerWidth - VIEW.width * scale) / 2)}px`;
    canvas.style.top = `${Math.floor((window.innerHeight - VIEW.height * scale) / 2)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function drawStage() {
    // Dusk sky, ember sun, mountains, then the forge itself.
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#160a2b');
    sky.addColorStop(0.55, '#4a1042');
    sky.addColorStop(0.85, '#a83c12');
    sky.addColorStop(1, '#ff7a18');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);
    const sunGlow = ctx.createRadialGradient(640, 470, 10, 640, 470, 260);
    sunGlow.addColorStop(0, 'rgba(255, 190, 80, 0.85)');
    sunGlow.addColorStop(0.4, 'rgba(255, 122, 24, 0.35)');
    sunGlow.addColorStop(1, 'rgba(255, 122, 24, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(380, 210, 520, 520);
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(640, 470, 62, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2a1130';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(180, 380);
    ctx.lineTo(340, 500);
    ctx.lineTo(520, 400);
    ctx.lineTo(700, 520);
    ctx.lineTo(880, 390);
    ctx.lineTo(1060, 510);
    ctx.lineTo(1280, 420);
    ctx.lineTo(1280, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a1a44';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(220, 470);
    ctx.lineTo(430, 560);
    ctx.lineTo(640, 480);
    ctx.lineTo(860, 560);
    ctx.lineTo(1080, 470);
    ctx.lineTo(1280, 550);
    ctx.lineTo(1280, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();
    // The forge: furnace with an arched glowing mouth on the left, anvil on the right.
    ctx.fillStyle = '#1d1026';
    ctx.fillRect(60, 430, 130, 210);
    ctx.fillStyle = '#2c1836';
    ctx.fillRect(60, 430, 130, 14);
    ctx.beginPath();
    ctx.moveTo(95, 600);
    ctx.lineTo(95, 560);
    ctx.arc(125, 560, 30, Math.PI, 0);
    ctx.lineTo(155, 600);
    ctx.closePath();
    const furnace = ctx.createRadialGradient(125, 575, 4, 125, 575, 44);
    furnace.addColorStop(0, '#fff3c4');
    furnace.addColorStop(0.5, '#ff7a18');
    furnace.addColorStop(1, 'rgba(255, 122, 24, 0)');
    ctx.fillStyle = furnace;
    ctx.fill();
    ctx.strokeStyle = '#ff7a18';
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(95, 600);
    ctx.lineTo(95, 560);
    ctx.arc(125, 560, 30, Math.PI, 0);
    ctx.lineTo(155, 600);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#241329';
    ctx.fillRect(1080, 560, 130, 80);
    ctx.fillRect(1095, 540, 100, 24);
    ctx.strokeStyle = 'rgba(255, 122, 24, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1080, 560);
    ctx.lineTo(1210, 560);
    ctx.moveTo(1095, 540);
    ctx.lineTo(1195, 540);
    ctx.stroke();
    ctx.strokeStyle = '#3a2340';
    ctx.lineWidth = 4;
    for (const cx of [300, 980]) {
      ctx.beginPath();
      ctx.moveTo(cx, 300);
      ctx.lineTo(cx, 470);
      ctx.stroke();
    }
    // Torches with teardrop flames that flicker.
    for (const tx of [230, 1050]) {
      const flick = Math.sin(frame * 0.3 + tx) * 3;
      const flame = ctx.createRadialGradient(tx, 414 + flick, 2, tx, 414 + flick, 26);
      flame.addColorStop(0, '#ffe9a3');
      flame.addColorStop(0.6, '#ff7a18');
      flame.addColorStop(1, 'rgba(255, 122, 24, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.ellipse(tx, 414 + flick, 13, 22 + flick, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#3a2340';
      ctx.fillRect(tx - 4, 440, 8, 60);
    }
    // Basalt floor with pulsing lava cracks.
    ctx.fillStyle = '#171019';
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = '#241a2e';
    ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
    const pulse = 0.55 + 0.3 * Math.sin(frame * 0.05);
    ctx.strokeStyle = `rgba(255, 122, 24, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(120, 668);
    ctx.lineTo(300, 660);
    ctx.lineTo(430, 676);
    ctx.lineTo(620, 662);
    ctx.moveTo(820, 672);
    ctx.lineTo(1000, 660);
    ctx.lineTo(1180, 674);
    ctx.stroke();
    // Drifting embers.
    if (embers.length < 46 && frame % 3 === 0) {
      embers.push({ x: 60 + Math.random() * 1160, y: GROUND_Y, v: 0.6 + Math.random() * 1.2, s: 1 + Math.random() * 2, drift: Math.random() * 0.6 - 0.3 });
    }
    ctx.fillStyle = '#ffb020';
    for (let i = embers.length - 1; i >= 0; i -= 1) {
      const e = embers[i];
      e.y -= e.v;
      e.x += e.drift + Math.sin(frame * 0.05 + i) * 0.3;
      ctx.globalAlpha = Math.max(0, Math.min(1, (e.y - 240) / 300));
      ctx.fillRect(e.x, e.y, e.s, e.s);
      if (e.y < 220) embers.splice(i, 1);
    }
    ctx.globalAlpha = 1;
  }

  function drawFighter(f) {
    const d = f.def;
    const ground = GROUND_Y - f.y;
    const dir = f.facing;
    ctx.save();
    ctx.translate(f.x, ground);
    // Drop shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 46, 8, 0, 0, TAU);
    ctx.fill();
    // Fighters draw bigger than their logic size: presence on screen matters.
    ctx.scale(dir * FIGHTER_SCALE, FIGHTER_SCALE);
    if (f.state === 'ko') {
      // The flip above mirrors the rotation, so an unsigned angle falls the same way.
      ctx.rotate(Math.PI * 0.48);
      ctx.translate(0, -14);
    }
    const bob = f.state === 'idle' ? Math.sin(frame * 0.08) * 2 : 0;
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 10 : 0;
    const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' && f.move ? 0.14 : 0;
    ctx.translate(0, bob);
    ctx.rotate(lean);
    // Legs.
    const hipY = -78;
    if (f.state === 'jump') {
      limb(ctx, -6, hipY, -18, -34, d.dark, 13);
      limb(ctx, 6, hipY, 20, -40, d.dark, 13);
    } else if (f.state === 'ko') {
      limb(ctx, -6, hipY, -34, -6, d.dark, 13);
      limb(ctx, 6, hipY, 34, -6, d.dark, 13);
    } else {
      limb(ctx, -6, hipY, -16 + swing, 0, d.dark, 13);
      limb(ctx, 6, hipY, 16 - swing, 0, d.dark, 13);
    }
    // Torso.
    ctx.fillStyle = d.body;
    rr(ctx, -26, -128, 52, 54, 10);
    ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.fillRect(-26, -84, 52, 5);
    // Belt and chest plate.
    ctx.fillStyle = d.dark;
    ctx.fillRect(-26, -100, 52, 6);
    // Head: helm for Kora, hood for Volt.
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.arc(2, -142, 17, 0, TAU);
    ctx.fill();
    if (d.id === 'kora') {
      ctx.fillStyle = d.trim;
      ctx.beginPath();
      ctx.moveTo(-12, -152);
      ctx.lineTo(-30, -172);
      ctx.lineTo(-8, -158);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, -154);
      ctx.lineTo(32, -170);
      ctx.lineTo(12, -156);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff7ed';
      ctx.fillRect(8, -146, 6, 4);
    } else {
      ctx.fillStyle = d.trim;
      ctx.beginPath();
      ctx.moveTo(-14, -148);
      ctx.lineTo(2, -168);
      ctx.lineTo(18, -146);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff7ed';
      ctx.fillRect(8, -146, 6, 4);
    }
    // Arms and weapon, by pose.
    const armY = -112;
    if (f.state === 'block' || f.state === 'blockstun') {
      limb(ctx, -10, armY, 30, -96, d.body, 11);
      limb(ctx, 8, armY, 34, -118, d.body, 11);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(44, -108, 30, -1.2, 1.2);
      ctx.stroke();
    } else if (f.state === 'attack' && f.move) {
      const m = f.move;
      const prog = Math.min(1, f.stateT / (m.data.startup + m.data.active));
      const reach = 34 + prog * (m.data.range * 0.7);
      if (m.name === 'light') {
        limb(ctx, 6, armY, reach, armY + 4, d.body, 11);
        ctx.fillStyle = d.trim;
        ctx.beginPath();
        ctx.arc(reach + 6, armY + 4, 8, 0, TAU);
        ctx.fill();
      } else if (m.name === 'heavy') {
        limb(ctx, 6, armY, reach - 8, armY - 26, d.body, 11);
        drawWeapon(ctx, reach, armY - 30, m.name, d, prog);
      } else {
        limb(ctx, 6, armY, reach, armY - 10, d.body, 11);
        limb(ctx, -8, armY, reach - 20, armY - 34, d.body, 11);
        drawWeapon(ctx, reach + 6, armY - 16, m.name, d, prog);
        ctx.strokeStyle = d.glow;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(20, -100, 44, -0.6, 1.4);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      limb(ctx, -12, armY, -26, armY + 16, d.body, 11);
    } else if (f.state === 'hit') {
      limb(ctx, -10, armY, -26, -140, d.body, 11);
      limb(ctx, 8, armY, 26, -138, d.body, 11);
    } else {
      limb(ctx, -10, armY, -22 + swing * 0.5, armY + 34, d.body, 11);
      limb(ctx, 8, armY, 20 - swing * 0.5, armY + 30, d.body, 11);
      drawWeapon(ctx, 26, armY + 34, 'rest', d, 0);
    }
    // Hit flash: a tight white veil over the torso and head, never a full-body box.
    if (f.flash > 0) {
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#ffffff';
      rr(ctx, -26, -128, 52, 54, 10);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(2, -142, 17, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawWeapon(ctx, x, y, kind, d, prog) {
    ctx.save();
    ctx.translate(x, y);
    if (kind === 'rest') {
      ctx.rotate(0.5);
      if (d.id === 'kora') {
        ctx.fillStyle = '#d8dee9';
        ctx.fillRect(-3, -52, 6, 52);
        ctx.fillStyle = d.trim;
        ctx.fillRect(-8, -4, 16, 5);
        ctx.fillStyle = '#5c1410';
        ctx.fillRect(-3, 0, 6, 14);
      } else {
        ctx.fillStyle = '#d8dee9';
        ctx.fillRect(-2, -26, 4, 26);
        ctx.fillStyle = d.trim;
        ctx.fillRect(-5, -2, 10, 4);
      }
    } else {
      const angle = kind === 'heavy' ? -0.9 + prog * 1.8 : -0.4 + prog * 1.2;
      ctx.rotate(angle);
      if (d.id === 'kora') {
        ctx.fillStyle = '#e8eef7';
        ctx.fillRect(-4, -72, 8, 72);
        ctx.fillStyle = d.trim;
        ctx.fillRect(-10, -6, 20, 6);
        ctx.fillStyle = '#5c1410';
        ctx.fillRect(-4, 0, 8, 16);
      } else {
        ctx.fillStyle = '#e8eef7';
        ctx.fillRect(-3, -40, 6, 40);
        ctx.fillStyle = '#a78bfa';
        ctx.fillRect(-7, -4, 14, 5);
      }
    }
    ctx.restore();
  }

  function healthBar(x, y, w, h, hp, ghostHp, fill, flip) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    rr(ctx, x, y, w, h, 6);
    ctx.fill();
    const gw = (w - 4) * (ghostHp / MAX_HP);
    ctx.fillStyle = '#f8fafc';
    if (flip) ctx.fillRect(x + w - 2 - gw, y + 2, gw, h - 4);
    else ctx.fillRect(x + 2, y + 2, gw, h - 4);
    const hw = (w - 4) * (hp / MAX_HP);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, fill);
    grad.addColorStop(1, COLORS.gold);
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - 2 - hw, y + 2, hw, h - 4);
    else ctx.fillRect(x + 2, y + 2, hw, h - 4);
    ctx.strokeStyle = 'rgba(255, 247, 237, 0.5)';
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 6);
    ctx.stroke();
  }

  function drawHUD(world) {
    const { p1, p2 } = world;
    ghost.p1 += (p1.hp - ghost.p1) * 0.06;
    ghost.p2 += (p2.hp - ghost.p2) * 0.06;
    // Combo popups.
    for (const [key, f] of [['p1', p1], ['p2', p2]]) {
      if (f.combo >= 2) {
        if (pop[key].n !== f.combo) {
          pop[key] = { n: f.combo, t: 12 };
        }
      }
      if (pop[key].t > 0) pop[key].t -= 1;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillStyle = COLORS.white;
    ctx.fillText('KORA', 40, 26);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '500 14px system-ui, sans-serif';
    ctx.fillText('Ember Knight  •  P1: A/D move, W jump, S block, F/G/H strike', 120, 26);
    ctx.textAlign = 'right';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillStyle = COLORS.white;
    ctx.fillText('VOLT', 1240, 26);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '500 14px system-ui, sans-serif';
    ctx.fillText('P2: Arrows move, Up jump, Down block, J/K/L strike  •  Storm Rogue', 1160, 26);
    healthBar(40, 34, 520, 26, p1.hp, ghost.p1, '#e5484d', false);
    healthBar(720, 34, 520, 26, p2.hp, ghost.p2, '#38bdf8', true);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < p1.roundsWon ? COLORS.gold : 'rgba(255, 247, 237, 0.25)';
      ctx.beginPath();
      ctx.arc(52 + i * 26, 76, 8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? COLORS.gold : 'rgba(255, 247, 237, 0.25)';
      ctx.beginPath();
      ctx.arc(1228 - i * 26, 76, 8, 0, TAU);
      ctx.fill();
    }
    // Meter bars.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    rr(ctx, 40, 92, 300, 10, 5);
    ctx.fill();
    rr(ctx, 940, 92, 300, 10, 5);
    ctx.fill();
    ctx.fillStyle = p1.meter >= 50 ? COLORS.gold : COLORS.ember;
    ctx.fillRect(42, 94, 296 * (p1.meter / MAX_METER), 6);
    ctx.fillStyle = p2.meter >= 50 ? COLORS.gold : COLORS.storm;
    ctx.fillRect(942, 94, 296 * (p2.meter / MAX_METER), 6);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(p1.meter >= 50 ? 'SPECIAL READY — H' : 'METER', 40, 118);
    ctx.textAlign = 'right';
    ctx.fillText(p2.meter >= 50 ? 'SPECIAL READY — L' : 'METER', 1240, 118);
    // Timer.
    ctx.fillStyle = 'rgba(20, 9, 31, 0.85)';
    ctx.beginPath();
    ctx.arc(640, 52, 32, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = COLORS.white;
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(world.timer))), 640, 63);
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(world.screen === 'matchEnd' ? 'FINAL' : `ROUND ${world.round}`, 640, 100);
    // Combo popups.
    for (const [key, f, x] of [['p1', p1, 200], ['p2', p2, 1080]]) {
      if (f.combo >= 2 && pop[key].t > 0) {
        const scale = 1 + (pop[key].t / 12) * 0.35;
        ctx.save();
        ctx.translate(x, 190);
        ctx.scale(scale, scale);
        ctx.font = '800 44px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#14091f';
        ctx.strokeText(`${f.combo} HITS!`, 0, 0);
        ctx.fillStyle = f.def.id === 'kora' ? '#ffb020' : '#7dd3fc';
        ctx.fillText(`${f.combo} HITS!`, 0, 0);
        ctx.restore();
      }
    }
    // Floating damage numbers.
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const fl of world.floaters) {
      ctx.globalAlpha = Math.max(0, fl.life / 40);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#14091f';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = '#fff7ed';
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
    // Hit sparks.
    for (const s of world.sparks) {
      const a = s.life / 12;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = a;
      ctx.strokeStyle = s.kind === 'special' ? COLORS.gold : '#ffe9a3';
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i += 1) {
        const ang = (i / 8) * TAU + s.r * 0.05;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 6, Math.sin(ang) * 6);
        ctx.lineTo(Math.cos(ang) * (10 + s.r), Math.sin(ang) * (10 + s.r));
        ctx.stroke();
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 6 + s.r, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(banner) {
    if (!banner) return;
    const popIn = Math.min(1, banner.t / 10);
    const fade = banner.t > banner.total - 15 ? Math.max(0, (banner.total - banner.t) / 15) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(640, 330);
    ctx.scale(popIn, popIn);
    ctx.font = '900 96px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#14091f';
    ctx.strokeText(banner.text, 0, 0);
    ctx.fillStyle = banner.text === 'K.O.' ? '#ff5a3c' : COLORS.gold;
    ctx.fillText(banner.text, 0, 0);
    if (banner.sub) {
      ctx.font = '600 24px system-ui, sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeText(banner.sub, 0, 48);
      ctx.fillStyle = COLORS.white;
      ctx.fillText(banner.sub, 0, 48);
    }
    ctx.restore();
  }

  function drawMenu(world, best) {
    ctx.fillStyle = 'rgba(20, 9, 31, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.font = '900 92px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#14091f';
    ctx.strokeText('EMBER CLASH', 640, 150);
    ctx.fillText('EMBER CLASH', 640, 150);
    ctx.fillStyle = COLORS.white;
    ctx.font = '600 28px system-ui, sans-serif';
    ctx.fillText('— Duel of the Forge —', 640, 196);
    // Fighter cards.
    for (const [def, x] of [[world.p1.def, 330], [world.p2.def, 950]]) {
      ctx.fillStyle = 'rgba(29, 16, 38, 0.92)';
      rr(ctx, x - 190, 230, 380, 190, 14);
      ctx.fill();
      ctx.strokeStyle = def.body;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = def.body;
      ctx.font = '800 34px system-ui, sans-serif';
      ctx.fillText(def.name, x, 278);
      ctx.fillStyle = COLORS.muted;
      ctx.font = '500 17px system-ui, sans-serif';
      ctx.fillText(def.title, x, 306);
      ctx.fillStyle = COLORS.white;
      ctx.font = '500 16px system-ui, sans-serif';
      ctx.fillText(def.blurb, x, 338);
      const stats = def.id === 'kora'
        ? [['Power', 0.95], ['Speed', 0.45], ['Reach', 0.9]]
        : [['Power', 0.55], ['Speed', 0.95], ['Reach', 0.55]];
      let sy = 362;
      for (const [label, v] of stats) {
        ctx.fillStyle = COLORS.muted;
        ctx.font = '600 13px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(label.toUpperCase(), x - 150, sy);
        ctx.fillStyle = 'rgba(255, 247, 237, 0.2)';
        ctx.fillRect(x - 70, sy - 10, 170, 8);
        ctx.fillStyle = def.body;
        ctx.fillRect(x - 70, sy - 10, 170 * v, 8);
        sy += 20;
      }
      ctx.textAlign = 'center';
    }
    // Controls.
    ctx.fillStyle = COLORS.white;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('P1 — KORA:  A / D move   •   W jump   •   S block   •   F light   •   G heavy   •   H special', 640, 468);
    ctx.fillText('P2 — VOLT:  ← / → move   •   ↑ jump   •   ↓ block   •   J light   •   K heavy   •   L special', 640, 498);
    ctx.fillStyle = COLORS.gold;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('ENTER — 2 PLAYERS      •      C — VS CPU', 640, 552);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText('Best of 3 rounds • 60 seconds • First to 2 rounds wins • P pause • R restart • M mute', 640, 590);
    ctx.fillText('Two players, one keyboard. Best played on desktop.', 640, 618);
    if (best > 0) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillText(`Matches won: ${best}`, 640, 650);
    }
  }

  function drawMatchEnd(world, share, copied) {
    ctx.fillStyle = 'rgba(20, 9, 31, 0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const w = world.matchWinner;
    const loser = w === world.p1 ? world.p2 : world.p1;
    ctx.fillStyle = 'rgba(29, 16, 38, 0.96)';
    rr(ctx, 260, 120, 760, 480, 18);
    ctx.fill();
    ctx.strokeStyle = w.def.body;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = w.def.body;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText(`${w.def.name} WINS`, 640, 200);
    ctx.fillStyle = COLORS.white;
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText(`${w.roundsWon} — ${loser.roundsWon}`, 640, 258);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('ROUNDS', 640, 282);
    const rows = [
      ['Damage dealt', `${world.p1.damageDealt}`, `${world.p2.damageDealt}`],
      ['Max combo', `${world.p1.maxCombo} hits`, `${world.p2.maxCombo} hits`],
      ['Match time', `${Math.round(world.matchTime)}s`, `${Math.round(world.matchTime)}s`],
    ];
    let y = 322;
    ctx.font = '600 19px system-ui, sans-serif';
    for (const [label, a, b] of rows) {
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(label, 640, y);
      ctx.fillStyle = COLORS.white;
      ctx.textAlign = 'left';
      ctx.fillText(a, 330, y);
      ctx.textAlign = 'right';
      ctx.fillText(b, 950, y);
      ctx.textAlign = 'center';
      y += 34;
    }
    ctx.fillStyle = '#1d1026';
    rr(ctx, 300, 440, 680, 52, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 247, 237, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = COLORS.white;
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText(share, 640, 472);
    ctx.fillStyle = copied ? '#4ade80' : COLORS.gold;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(copied ? 'Copied — share it!' : 'Press C to copy your result', 640, 524);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText('ENTER — Rematch    •    ESC — Menu', 640, 562);
  }

  function draw(state) {
    frame += 1;
    const { world, screen } = state;
    ctx.save();
    if (world.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    drawStage();
    if (screen === SCREEN_MENU) {
      drawFighter(world.p1);
      drawFighter(world.p2);
      drawMenu(world, state.best || 0);
    } else {
      drawFighter(world.p1);
      drawFighter(world.p2);
      drawHUD(world);
      drawBanner(world.banner);
      if (screen === SCREEN_MATCH_END) drawMatchEnd(world, state.share || '', !!state.copied);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(20, 9, 31, 0.7)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        ctx.fillStyle = COLORS.white;
        ctx.font = '900 64px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', 640, 350);
        ctx.font = '500 20px system-ui, sans-serif';
        ctx.fillStyle = COLORS.muted;
        ctx.fillText('Press P to resume', 640, 392);
      }
    }
    ctx.restore();
  }

  return { draw };
}
