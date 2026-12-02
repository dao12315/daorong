import Phaser from 'phaser';
import {
  GRID_SIZE,
  ISLANDS_BY_ID,
  IslandConfig,
  IslandId,
  TILE_HEIGHT,
  TILE_WIDTH,
} from '../../config/islands.config';
import { IsoMath } from '../iso/IsoMath';
import { IslandGrid } from '../iso/IslandGrid';
import { EventBus, GAME_EVENTS, PeacefulDragonState, SwitchIslandPayload } from '../EventBus';
import { DragonRuntime } from '../../runtime/DragonRuntime';
import { useGameStore } from '../../store/useGameStore';
import { useStudioStore } from '../../studio/store/useStudioStore';
import { loadStudioProject } from '../../studio/storage/studioDb';

interface AmbientParticle {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
  baseAlpha: number;
}

interface CloudSprite {
  sprite: Phaser.GameObjects.Image;
  speed: number;
  baseY: number;
}

export class BaseIslandScene extends Phaser.Scene {
  private islandConfig!: IslandConfig;
  private islandGrid!: IslandGrid;

  // Ordered rendering layers
  private skyBackgroundLayer!: Phaser.GameObjects.Container;
  private floatingCloudsLayer!: Phaser.GameObjects.Container;
  private islandCliffBaseLayer!: Phaser.GameObjects.Container;
  private groundTileLayer!: Phaser.GameObjects.Container;
  private entityAndDecorLayer!: Phaser.GameObjects.Container;
  private ambientEffectsLayer!: Phaser.GameObjects.Container;
  private debugOverlayGraphics!: Phaser.GameObjects.Graphics;
  private debugHoverText!: Phaser.GameObjects.Text;

  private clouds: CloudSprite[] = [];
  private ambientParticles: AmbientParticle[] = [];
  private animatedSprites: Array<{ sprite: Phaser.GameObjects.Image; baseY: number; amp: number; speed: number }> = [];
  private dragonRuntime: DragonRuntime | null = null;
  private statusSyncTimer = 0;

  private debugEnabled = false;
  private hoveredTile: { gridX: number; gridY: number } | null = null;

  // Camera pan & zoom state
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartScrollX = 0;
  private camStartScrollY = 0;
  private pinchStartDist = 0;
  private pinchStartZoom = 1;

  // Island center in world space
  private islandCenterX = 0;
  private islandCenterY = 0;

  constructor() {
    super({ key: 'BaseIslandScene' });
  }

  public init(data?: { islandId?: IslandId }) {
    const id = data?.islandId ?? useGameStore.getState().currentIslandId;
    this.islandConfig = ISLANDS_BY_ID[id] ?? ISLANDS_BY_ID.dragon_haven;
    const studioOverride = useStudioStore.getState().islandConfigs[this.islandConfig.id];
    this.islandGrid = new IslandGrid(this.islandConfig, studioOverride);
    this.debugEnabled = useGameStore.getState().debugOverlay;

    const center = IsoMath.gridToWorld((GRID_SIZE - 1) / 2, (GRID_SIZE - 1) / 2);
    this.islandCenterX = center.worldX;
    this.islandCenterY = center.worldY;
  }

  public create() {
    this.clouds = [];
    this.ambientParticles = [];
    this.animatedSprites = [];
    this.dragonRuntime = null;
    this.statusSyncTimer = 0;

    // Create layers in strict depth order
    this.skyBackgroundLayer = this.add.container(0, 0).setDepth(-1000).setScrollFactor(0);
    this.floatingCloudsLayer = this.add.container(0, 0).setDepth(-500);
    this.islandCliffBaseLayer = this.add.container(0, 0).setDepth(100);
    this.groundTileLayer = this.add.container(0, 0).setDepth(200);
    this.entityAndDecorLayer = this.add.container(0, 0).setDepth(500);
    this.ambientEffectsLayer = this.add.container(0, 0).setDepth(2000);

    this.debugOverlayGraphics = this.add.graphics().setDepth(3000);
    this.debugHoverText = this.add
      .text(0, 0, '', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: 'rgba(15, 23, 42, 0.88)',
        padding: { x: 6, y: 4 },
      })
      .setDepth(3001)
      .setOrigin(0.5, 1)
      .setVisible(false);

    this.buildSkyBackground();
    this.buildFloatingClouds();
    this.buildCliffBase();
    this.buildGroundTiles();
    this.buildPerimeterDecor();
    void this.initDragonRuntimeAndSpawn();
    this.buildAmbientEffects();
    this.setupCamera();
    this.setupInput();
    this.registerEvents();

    this.drawDebugOverlay();
    EventBus.emit(GAME_EVENTS.SCENE_READY, { islandId: this.islandConfig.id });
  }

  /**
   * Extension hook for Phase 2: returns the depth-sorted layer where dragons will be mounted.
   */
  public getDragonLayer(): Phaser.GameObjects.Container {
    return this.entityAndDecorLayer;
  }

  /**
   * Extension hook for Phase 2: access the island grid helpers directly from scene.
   */
  public getIslandGrid(): IslandGrid {
    return this.islandGrid;
  }

  private buildSkyBackground() {
    this.skyBackgroundLayer.removeAll(true);
    const { width, height } = this.scale;
    const texKey = `sky_grad_${this.islandConfig.id}`;

    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, this.islandConfig.skyColors.top);
    grad.addColorStop(1, this.islandConfig.skyColors.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);

    if (this.textures.exists(texKey)) {
      this.textures.remove(texKey);
    }
    this.textures.addCanvas(texKey, canvas);

    const skyImg = this.add.image(width / 2, height / 2, texKey);
    skyImg.setDisplaySize(width, height);
    this.skyBackgroundLayer.add(skyImg);
  }

  private buildFloatingClouds() {
    this.floatingCloudsLayer.removeAll(true);
    this.clouds = [];

    for (let i = 0; i < 10; i++) {
      const tex = `cloud_${i % 3}`;
      const cx = this.islandCenterX + Phaser.Math.Between(-900, 900);
      const cy = this.islandCenterY + Phaser.Math.Between(-360, 340);
      const cloud = this.add
        .image(cx, cy, tex)
        .setTint(this.islandConfig.cloudTint)
        .setAlpha(Phaser.Math.FloatBetween(0.55, 0.88))
        .setScale(Phaser.Math.FloatBetween(1.1, 2.2));
      this.floatingCloudsLayer.add(cloud);
      this.clouds.push({
        sprite: cloud,
        speed: this.islandConfig.cloudSpeed * Phaser.Math.FloatBetween(0.7, 1.4),
        baseY: cy,
      });
    }
  }

  private buildCliffBase() {
    this.islandCliffBaseLayer.removeAll(true);
  }

  private buildGroundTiles() {
    this.groundTileLayer.removeAll(true);
    const customArt = this.islandConfig.customArt;

    if (customArt && this.textures.exists(customArt.textureKey)) {
      const halfDiamondH = customArt.grassBottomY - customArt.diamondMidY;
      const scaleX = (GRID_SIZE * TILE_WIDTH) / customArt.width;
      const scaleY = ((GRID_SIZE * TILE_HEIGHT) / 2) / halfDiamondH;

      const artSprite = this.add.image(
        this.islandCenterX,
        this.islandCenterY,
        customArt.textureKey
      );
      artSprite.setOrigin(0.5, customArt.diamondMidY / customArt.height);
      artSprite.setScale(scaleX, scaleY);
      this.groundTileLayer.add(artSprite);
      return;
    }

    // Fallback: unified procedural pixel-art plateau aligned 1:1 with IsoMath (0, -16)
    const plateau = this.add.image(0, -16, `plateau_${this.islandConfig.id}`);
    plateau.setOrigin(0.5, 0);
    this.groundTileLayer.add(plateau);
  }

  private buildPerimeterDecor() {
    this.entityAndDecorLayer.removeAll(true);

    // Render isolated transparent PNG static objects (sorted by isometric depth)
    if (this.islandConfig.customObjects && this.islandConfig.customObjects.length > 0) {
      const sortedObjects = [...this.islandConfig.customObjects].sort(
        (a, b) => a.gridX + a.gridY - (b.gridX + b.gridY)
      );
      for (const obj of sortedObjects) {
        if (this.islandGrid.isWalkable(obj.gridX, obj.gridY)) continue;
        if (!this.textures.exists(obj.textureKey)) continue;

        const { worldX, worldY } = IsoMath.gridToWorld(obj.gridX, obj.gridY);
        const sprite = this.add.image(worldX, worldY + 8, obj.textureKey);
        const texSource = this.textures.get(obj.textureKey).getSourceImage() as HTMLImageElement;
        const scale = texSource?.width ? obj.targetWidth / texSource.width : 0.2;

        sprite.setOrigin(0.5, obj.originY ?? 0.88);
        sprite.setScale(scale);
        sprite.setDepth(IsoMath.computeDepth(obj.gridX, obj.gridY, 5));
        this.entityAndDecorLayer.add(sprite);
      }
      this.entityAndDecorLayer.sort('depth');
    }

    // Custom artwork islands already contain painted perimeter trees/bushes/rocks
    const customArt = this.islandConfig.customArt;
    if (customArt && this.textures.exists(customArt.textureKey)) {
      return;
    }

    // Sort placements by isometric depth (gridX + gridY)
    const sorted = [...this.islandConfig.perimeterDecor].sort(
      (a, b) => a.gridX + a.gridY - (b.gridX + b.gridY)
    );

    for (const item of sorted) {
      // Strictly enforce Phase 1 open-center rule
      if (this.islandGrid.isWalkable(item.gridX, item.gridY)) continue;

      const { worldX, worldY } = IsoMath.gridToWorld(item.gridX, item.gridY);
      const texKey = `decor_${item.type}`;
      if (!this.textures.exists(texKey)) continue;

      const sprite = this.add.image(worldX, worldY + 8, texKey);
      sprite.setOrigin(0.5, 0.85);
      if (item.scale) sprite.setScale(item.scale);
      if (item.flipX) sprite.setFlipX(true);
      sprite.setDepth(IsoMath.computeDepth(item.gridX, item.gridY, 5));

      this.entityAndDecorLayer.add(sprite);

      // Gentle bobbing for docked airship or banners
      if (item.type === 'docked_airship') {
        this.animatedSprites.push({ sprite, baseY: worldY + 8, amp: 5, speed: 0.0022 });
      }
    }

    this.entityAndDecorLayer.sort('depth');
  }

  private async initDragonRuntimeAndSpawn() {
    const runtime = new DragonRuntime(this, this.getDragonLayer(), this.islandGrid);
    this.dragonRuntime = runtime;

    const studioState = useStudioStore.getState();
    const project = studioState.isLoaded
      ? {
          species: studioState.speciesList,
          assets: studioState.assets,
          islandConfigs: studioState.islandConfigs,
        }
      : await loadStudioProject();

    if (!this.sys?.isActive()) return;

    const islandCfg = project.islandConfigs[this.islandConfig.id];
    if (islandCfg) {
      this.islandGrid = new IslandGrid(this.islandConfig, islandCfg);
      runtime.setGrid(this.islandGrid);
      this.drawDebugOverlay();
    }

    await runtime.registerAndLoad(project.species, project.assets);
    if (!this.sys?.isActive()) return;

    const spawns = islandCfg?.spawns ?? [];
    const allowFlying = islandCfg?.behaviorModifiers?.allowFlying ?? true;

    for (const rule of spawns) {
      for (let i = 0; i < rule.count; i++) {
        const inst = runtime.spawn({
          speciesId: rule.speciesId,
          islandId: this.islandConfig.id,
          position:
            this.islandConfig.id === 'dragon_haven' && i === 0
              ? { x: 8, y: 8 }
              : undefined,
          nickname:
            this.islandConfig.id === 'dragon_haven' && i === 0 ? 'Ember' : undefined,
        });
        inst?.setAllowFlying(allowFlying);
      }
    }

    this.emitPrimaryDragonStatus();
  }

  private emitPrimaryDragonStatus() {
    const primary = this.dragonRuntime?.getInstances()[0];
    if (!primary) return;
    const snap = primary.getSnapshot();
    const mappedState: PeacefulDragonState =
      snap.stateName === 'FLYING' || snap.stateName === 'FLY'
        ? 'FLY'
        : snap.stateName === 'HUNGRY' || snap.stateName === 'EATING'
          ? 'HUNGRY'
          : snap.stateName === 'HAPPY' || snap.stateName === 'FULL'
            ? 'FULL'
            : 'WALK';

    EventBus.emit(GAME_EVENTS.DRAGON_STATUS_UPDATE, {
      name: snap.nickname,
      state: mappedState,
      hunger: Math.round(snap.stats.hunger),
    });
  }

  private buildAmbientEffects() {
    this.ambientEffectsLayer.removeAll(true);
    this.ambientParticles = [];

    const type = this.islandConfig.ambientType;
    const count = type === 'snow' || type === 'embers' ? 32 : 20;

    for (let i = 0; i < count; i++) {
      const px = this.islandCenterX + Phaser.Math.Between(-560, 560);
      const py = this.islandCenterY + Phaser.Math.Between(-300, 260);
      const tex =
        type === 'sparkles' || type === 'gold_sparkle' || type === 'magic_dust'
          ? 'particle_sparkle'
          : 'particle_dot';

      const sprite = this.add
        .image(px, py, tex)
        .setTint(this.islandConfig.ambientColor)
        .setAlpha(0.75)
        .setScale(type === 'snow' ? 1.1 : 1.0);

      let vx = Phaser.Math.FloatBetween(-8, 8);
      let vy = Phaser.Math.FloatBetween(-14, -4);

      if (type === 'snow') {
        vx = Phaser.Math.FloatBetween(-12, 14);
        vy = Phaser.Math.FloatBetween(18, 36);
      } else if (type === 'embers' || type === 'sun_rays') {
        vx = Phaser.Math.FloatBetween(-10, 10);
        vy = Phaser.Math.FloatBetween(-28, -12);
      } else if (type === 'wind_dust' || type === 'fast_clouds') {
        vx = Phaser.Math.FloatBetween(24, 48);
        vy = Phaser.Math.FloatBetween(-4, 4);
      }

      this.ambientEffectsLayer.add(sprite);
      this.ambientParticles.push({
        sprite,
        vx,
        vy,
        phase: Math.random() * Math.PI * 2,
        baseAlpha: Phaser.Math.FloatBetween(0.45, 0.95),
      });
    }
  }

  private setupCamera() {
    const cam = this.cameras.main;
    const boundW = 1900;
    const boundH = 1250;
    cam.setBounds(
      this.islandCenterX - boundW / 2,
      this.islandCenterY - boundH / 2,
      boundW,
      boundH
    );

    this.fitCameraToViewport();
    cam.centerOn(this.islandCenterX, this.islandCenterY + 36);
  }

  private fitCameraToViewport() {
    const cam = this.cameras.main;
    const { width, height } = this.scale;
    // Island plateau width 1184px, height ~ 790px including floating cliff underbelly
    const fitW = (width * 0.92) / 1184;
    const fitH = (height * 0.84) / 790;
    const idealZoom = Phaser.Math.Clamp(Math.min(fitW, fitH), 0.6, 1.35);
    cam.setZoom(idealZoom);
  }

  private setupInput() {
    // Enable multi-touch for pinch zoom
    this.input.addPointer(2);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.input.pointer1.isDown && this.input.pointer2.isDown) {
        this.isDragging = false;
        this.pinchStartDist = Phaser.Math.Distance.Between(
          this.input.pointer1.x,
          this.input.pointer1.y,
          this.input.pointer2.x,
          this.input.pointer2.y
        );
        this.pinchStartZoom = this.cameras.main.zoom;
        return;
      }

      this.isDragging = true;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.camStartScrollX = this.cameras.main.scrollX;
      this.camStartScrollY = this.cameras.main.scrollY;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const cam = this.cameras.main;

      // Two-finger pinch-to-zoom on mobile
      if (this.input.pointer1.isDown && this.input.pointer2.isDown && this.pinchStartDist > 0) {
        const dist = Phaser.Math.Distance.Between(
          this.input.pointer1.x,
          this.input.pointer1.y,
          this.input.pointer2.x,
          this.input.pointer2.y
        );
        const nextZoom = Phaser.Math.Clamp(
          this.pinchStartZoom * (dist / this.pinchStartDist),
          0.6,
          2.0
        );
        cam.setZoom(nextZoom);
        return;
      }

      // Camera drag pan
      if (this.isDragging && pointer.isDown) {
        const dx = (this.dragStartX - pointer.x) / cam.zoom;
        const dy = (this.dragStartY - pointer.y) / cam.zoom;
        cam.scrollX = this.camStartScrollX + dx;
        cam.scrollY = this.camStartScrollY + dy;
      }

      // Debug tile hover
      if (this.debugEnabled) {
        const { worldX, worldY } = IsoMath.screenToWorld(pointer.x, pointer.y, cam);
        const { gridX, gridY } = IsoMath.worldToGrid(worldX, worldY);
        if (this.islandGrid.inBounds(gridX, gridY)) {
          this.hoveredTile = { gridX, gridY };
        } else {
          this.hoveredTile = null;
        }
        this.drawDebugOverlay();
      }
    });

    this.input.on('pointerup', () => {
      if (!this.input.pointer1.isDown || !this.input.pointer2.isDown) {
        this.pinchStartDist = 0;
      }
      if (!this.input.activePointer.isDown) {
        this.isDragging = false;
      }
    });

    // Mouse wheel zoom
    this.input.on(
      'wheel',
      (_pointer: Phaser.Input.Pointer, _objs: unknown, _dx: number, dy: number) => {
        const cam = this.cameras.main;
        const nextZoom = Phaser.Math.Clamp(cam.zoom - dy * 0.001, 0.6, 2.0);
        cam.setZoom(nextZoom);
      }
    );

    // Toggle debug overlay with 'D' key (ignore when Dragon Animation Studio is open)
    this.input.keyboard?.on('keydown-D', () => {
      if (useStudioStore.getState().isStudioOpen) return;
      this.debugEnabled = !this.debugEnabled;
      useGameStore.getState().setDebugOverlay(this.debugEnabled);
      this.drawDebugOverlay();
    });
  }

  private registerEvents() {
    const onSwitchIsland = (payload: SwitchIslandPayload) => {
      if (!payload?.islandId || payload.islandId === this.islandConfig.id) return;
      this.scene.restart({ islandId: payload.islandId });
    };

    const onToggleDebug = (enabled?: boolean) => {
      this.debugEnabled = typeof enabled === 'boolean' ? enabled : !this.debugEnabled;
      this.drawDebugOverlay();
    };

    const onCameraReset = () => {
      this.fitCameraToViewport();
      this.cameras.main.centerOn(this.islandCenterX, this.islandCenterY + 12);
    };

    const onResize = () => {
      if (!this.sys?.isActive()) return;
      this.buildSkyBackground();
      this.fitCameraToViewport();
      this.cameras.main.centerOn(this.islandCenterX, this.islandCenterY + 12);
    };

    const onDragonSetState = (nextState: PeacefulDragonState) => {
      const primary = this.dragonRuntime?.getInstances()[0];
      if (!primary) return;
      const stateName =
        nextState === 'WALK'
          ? 'WALKING'
          : nextState === 'FLY'
            ? 'FLYING'
            : nextState === 'HUNGRY'
              ? 'HUNGRY'
              : 'HAPPY';
      primary.forceStateByName(stateName);
      this.emitPrimaryDragonStatus();
    };

    const onDragonFeed = () => {
      const primary = this.dragonRuntime?.getInstances()[0];
      primary?.interact('feed');
      this.emitPrimaryDragonStatus();
    };

    const onStudioHotReload = () => {
      if (!this.dragonRuntime || !this.sys?.isActive()) return;
      const studioState = useStudioStore.getState();
      const islandCfg = studioState.islandConfigs[this.islandConfig.id];
      if (islandCfg) {
        this.islandGrid = new IslandGrid(this.islandConfig, islandCfg);
        this.dragonRuntime.setGrid(this.islandGrid);
        this.drawDebugOverlay();
      }
      void this.dragonRuntime.registerAndLoad(studioState.speciesList, studioState.assets);
    };

    EventBus.on(GAME_EVENTS.SWITCH_ISLAND, onSwitchIsland);
    EventBus.on(GAME_EVENTS.TOGGLE_DEBUG, onToggleDebug);
    EventBus.on(GAME_EVENTS.CAMERA_RESET, onCameraReset);
    EventBus.on(GAME_EVENTS.DRAGON_SET_STATE, onDragonSetState);
    EventBus.on(GAME_EVENTS.DRAGON_FEED, onDragonFeed);
    EventBus.on(GAME_EVENTS.STUDIO_HOT_RELOAD, onStudioHotReload);
    this.scale.on('resize', onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      EventBus.off(GAME_EVENTS.SWITCH_ISLAND, onSwitchIsland);
      EventBus.off(GAME_EVENTS.TOGGLE_DEBUG, onToggleDebug);
      EventBus.off(GAME_EVENTS.CAMERA_RESET, onCameraReset);
      EventBus.off(GAME_EVENTS.DRAGON_SET_STATE, onDragonSetState);
      EventBus.off(GAME_EVENTS.DRAGON_FEED, onDragonFeed);
      EventBus.off(GAME_EVENTS.STUDIO_HOT_RELOAD, onStudioHotReload);
      this.scale.off('resize', onResize);
      this.dragonRuntime?.clear();
      this.dragonRuntime = null;
    });
  }

  private drawDebugOverlay() {
    this.debugOverlayGraphics.clear();

    if (!this.debugEnabled) {
      this.debugHoverText.setVisible(false);
      return;
    }

    const hw = TILE_WIDTH / 2;
    const hh = TILE_HEIGHT / 2;

    for (const tile of this.islandGrid.getAllTiles()) {
      const { worldX, worldY } = IsoMath.gridToWorld(tile.gridX, tile.gridY);
      const isWalkable = tile.zone === 'WALKABLE_GROUND';
      const isHovered =
        this.hoveredTile?.gridX === tile.gridX && this.hoveredTile?.gridY === tile.gridY;

      this.debugOverlayGraphics.fillStyle(
        isWalkable ? 0x22c55e : 0xef4444,
        isHovered ? 0.48 : 0.2
      );
      this.debugOverlayGraphics.lineStyle(
        isHovered ? 2 : 1,
        isHovered ? 0xfacc15 : 0xffffff,
        isHovered ? 0.95 : 0.35
      );

      this.debugOverlayGraphics.beginPath();
      this.debugOverlayGraphics.moveTo(worldX, worldY - hh);
      this.debugOverlayGraphics.lineTo(worldX + hw, worldY);
      this.debugOverlayGraphics.lineTo(worldX, worldY + hh);
      this.debugOverlayGraphics.lineTo(worldX - hw, worldY);
      this.debugOverlayGraphics.closePath();
      this.debugOverlayGraphics.fillPath();
      this.debugOverlayGraphics.strokePath();
    }

    if (this.hoveredTile) {
      const tile = this.islandGrid.getTile(this.hoveredTile.gridX, this.hoveredTile.gridY);
      const { worldX, worldY } = IsoMath.gridToWorld(
        this.hoveredTile.gridX,
        this.hoveredTile.gridY
      );
      this.debugHoverText
        .setText(`(${this.hoveredTile.gridX}, ${this.hoveredTile.gridY}) ${tile?.zone ?? ''}`)
        .setPosition(worldX, worldY - 18)
        .setVisible(true);
    } else {
      this.debugHoverText.setVisible(false);
    }
  }

  public update(time: number, delta: number) {
    const dt = delta / 1000;

    if (this.dragonRuntime) {
      this.dragonRuntime.update(time, delta);
      this.entityAndDecorLayer.sort('depth');
      this.statusSyncTimer += delta;
      if (this.statusSyncTimer >= 1000) {
        this.statusSyncTimer = 0;
        this.emitPrimaryDragonStatus();
      }
    }

    // Drift background clouds
    for (const c of this.clouds) {
      c.sprite.x += c.speed * dt;
      c.sprite.y = c.baseY + Math.sin(time * 0.0008 + c.baseY) * 4;
      if (c.sprite.x > this.islandCenterX + 1000) {
        c.sprite.x = this.islandCenterX - 1000;
      }
    }

    // Bobbing decor (airship)
    for (const anim of this.animatedSprites) {
      anim.sprite.y = anim.baseY + Math.sin(time * anim.speed) * anim.amp;
    }

    // Ambient environmental particles
    for (const p of this.ambientParticles) {
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      p.sprite.alpha = p.baseAlpha * (0.55 + 0.45 * Math.sin(time * 0.004 + p.phase));

      if (
        p.sprite.x < this.islandCenterX - 620 ||
        p.sprite.x > this.islandCenterX + 620 ||
        p.sprite.y < this.islandCenterY - 340 ||
        p.sprite.y > this.islandCenterY + 300
      ) {
        p.sprite.x = this.islandCenterX + Phaser.Math.Between(-520, 520);
        p.sprite.y =
          p.vy > 0
            ? this.islandCenterY - 290
            : p.vy < 0
              ? this.islandCenterY + 250
              : this.islandCenterY + Phaser.Math.Between(-240, 220);
      }
    }
  }
}
