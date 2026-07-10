import pygame
import sys
import random
import math

pygame.init()
pygame.mixer.init()

# Sounds
jump_sfx = pygame.mixer.Sound("sounds/jump.wav")
death_sfx = pygame.mixer.Sound("sounds/death.wav")
shape_sfx = pygame.mixer.Sound("sounds/shape.wav")
jump_sfx.set_volume(0.1)
death_sfx.set_volume(0.1)
shape_sfx.set_volume(0.1)

# Window settings
WIDTH, HEIGHT = 900, 500
WORLD_WIDTH = 5000

screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("SHIFT//RUN")

clock = pygame.time.Clock()
FPS = 60

# Camera
camera_x = 0
CAMERA_LERP = 0.1   # softness (0.05 = floaty, 0.2 = snappy)
CAMERA_SCROLL_SPEED = 1.2  # base auto-scroll speed
shake_timer = 0
SHAKE_STRENGTH = 6
death_flash = 0
lava_wave_offset = 0

# Colours
WHITE = (255, 255, 255)
BLUE = (50, 100, 255)
GREEN = (50, 200, 100)
RED = (220, 50, 50)
BG_TOP = (20, 25, 45)      # softer navy
BG_BOTTOM = (12, 12, 22)  # dark but readable
ZONE_BACKGROUNDS = [
    ((20, 25, 45), (12, 12, 22)),   # Zone 1 – cold blue
    ((30, 20, 40), (15, 10, 25)),   # Zone 2 – purple
    ((25, 35, 35), (10, 20, 20)),   # Zone 3 – toxic teal
    ((40, 20, 10), (20, 10, 5)),    # Zone 4 – heat/orange
]
ZONE_PARTICLE_COLORS = [
    (80, 120, 255),   # Zone 1 – blue
    (180, 90, 255),   # Zone 2 – purple
    (90, 255, 220),   # Zone 3 – teal
    (255, 140, 60),   # Zone 4 – orange
]
ZONE_GLOW = [2, 3, 4, 5]
UI_COLOR = (220, 230, 255)

def draw_spikes(screen, spike_rect, direction, camera_x, shake_x):
    spike_count = spike_rect.width // 18
    pulse = int(pygame.time.get_ticks() / 120) % 4

    for i in range(spike_count):
        x = spike_rect.x - camera_x + shake_x + i * 18
        y = spike_rect.y

        if direction == "up":
            points = [
                (x, y + spike_rect.height),
                (x + 9, y - 14 + pulse),
                (x + 18, y + spike_rect.height)
            ]
        else:  # down
            points = [
                (x, y),
                (x + 9, y + 14 - pulse),
                (x + 18, y)
            ]

        # Glow
        for g in range(3, 0, -1):
            glow = [(px, py - g) for px, py in points]
            pygame.draw.polygon(screen, (255, 60, 60, 20), glow)

        # Core spike
        pygame.draw.polygon(screen, (20, 20, 20), points)

        # Neon inner
        inner = [
            (points[0][0] + 2, points[0][1]),
            (points[1][0], points[1][1] + (3 if direction == "down" else -3)),
            (points[2][0] - 2, points[2][1])
        ]
        pygame.draw.polygon(screen, (255, 80, 80), inner)   # hot neon red

def draw_tunnel(screen, rect, camera_x, shake_x):
    x = rect[0] - camera_x + shake_x
    y, w, h = rect[1], rect[2], rect[3]

    # --- ZONE COLOR ---
    zone_width = WORLD_WIDTH // 4
    zone = int(min(rect[0] // zone_width, 3))

    NEON_COLORS = [
        (0, 180, 255),   # Zone 1 – Blue
        (0, 255, 170),   # Zone 2 – Green
        (255, 220, 0),   # Zone 3 – Yellow
        (255, 80, 80)    # Zone 4 – Red
    ]

    neon = NEON_COLORS[zone]

    # --- OUTER FRAME (lighter metal) ---
    pygame.draw.rect(
        screen,
        (45, 45, 55),
        (x, y, w, h),
        border_radius=8
    )

    # --- INNER HOLLOW (clearly visible) ---
    inner_margin = 8
    pygame.draw.rect(
        screen,
        (10, 12, 20),
        (x + inner_margin, y + inner_margin,
         w - inner_margin * 2, h - inner_margin * 2),
        border_radius=6
    )

    # --- NEON RIM ---
    pygame.draw.rect(screen, neon, (x, y + 2, w, 3))
    pygame.draw.rect(screen, neon, (x, y + h - 5, w, 3))

    # --- INNER GLOW STRIP ---
    glow_surf = pygame.Surface((w, h), pygame.SRCALPHA)
    pygame.draw.rect(
        glow_surf,
        (*neon, 25),
        glow_surf.get_rect(),
        border_radius=8
    )
    screen.blit(glow_surf, (x, y))

    # --- DEPTH LINES (gives tunnel feel) ---
    for i in range(1, 5):
        lx = x + i * (w // 5)
        pygame.draw.line(
            screen,
            (60, 60, 75),
            (lx, y + inner_margin),
            (lx, y + h - inner_margin),
            1
        )


def draw_lava(screen, lava_rect, camera_x, shake_x):
    global lava_wave_offset

    lava_wave_offset += 0.08

    base_x = lava_rect.x - camera_x + shake_x
    base_y = lava_rect.y

    # Lava body
    pygame.draw.rect(
        screen,
        (255, 80, 0),
        (base_x, base_y, lava_rect.width, lava_rect.height)
    )

    # Animated surface waves
    wave_height = 6
    wave_width = 18

    for i in range(0, lava_rect.width, wave_width):
        offset = int(4 * math.sin(lava_wave_offset + i * 0.05))
        points = [
            (base_x + i, base_y),
            (base_x + i + wave_width // 2, base_y - wave_height + offset),
            (base_x + i + wave_width, base_y)
        ]
        pygame.draw.polygon(screen, (255, 120, 40), points)

    # Glow overlay
    glow = pygame.Surface((lava_rect.width, lava_rect.height), pygame.SRCALPHA)
    glow.fill((255, 100, 0, 40))
    screen.blit(glow, (base_x, base_y))

def draw_platform(screen, rect, camera_x, shake_x, glow_strength):
    x = rect[0] - camera_x + shake_x
    y, w, h = rect[1], rect[2], rect[3]

    pygame.draw.rect(screen, (30, 30, 35), (x, y, w, h))

    for i in range(glow_strength, 0, -1):
        pygame.draw.rect(
            screen,
            (0, 180, 255, 18),
            (x - i, y - i, w + i*2, h + i*2),
            1
        )

    pygame.draw.rect(screen, (0, 180, 255), (x, y, w, 3))


    # Platform shadow (depth)
    pygame.draw.rect(screen, (10, 10, 15), (x, y + 3, w, h))

    # Main platform body
    pygame.draw.rect(screen, (45, 45, 55), (x, y, w, h))

    # Neon top edge (landing cue)
    pygame.draw.rect(screen, (0, 200, 255), (x, y, w, 3))

    # Main body
    pygame.draw.rect(screen, (35, 35, 40), (x, y, w, h))

    # Top neon edge
    pygame.draw.rect(screen, (0, 180, 255), (x, y, w, 3))

# Parkour
# Platforms (x, y, width, height)
platforms = [
    (0, HEIGHT - 50, WIDTH, 50),        # Ground
    (200, 350, 150, 20),                # Platform 1 (approach)
    (360, 285, 130, 20),                # Support for tunnel
    (525, 290, 150, 20),                # Second Plat   
    (775, 170, 150, 20),                # Third Plat

    # --- ZONE 2: Shape Chain ---
    (1120, 340, 160, 20),   # Square landing
    (1235, 200, 125, 20),
    (1385, 320, 100, 20),   # Small precision platform
    (1600, 280, 120, 20),

    # --- ZONE 3: Precision Parkour ---
    (1800, 340, 60, 15),
    (1800, 195, 490, 15),   # Zone 3 ceiling
    (1920, 320, 60, 15),
    (2040, 300, 60, 15),
    (2150, 320, 65, 15),
    (2290, 340, 60, 15),

    # --- ZONE 4: Final Combo ---
    (2500, 340, 120, 20),   # Entry platform
    (2500, 140, 1100, 20),  # Ceiling
    (2700, 290, 120, 20),   # Tunnel support 1
    (2900, 350, 60, 20),    # Path 1
    (3050, 290, 120, 20),   # Tunnel support 2
    (3250, 350, 60, 20),    # Path 2
    (3400, 290, 120, 20),   # Tunnel support 3
    (3630, 400, 60, 20),   # Final path 1
    (3775, 325, 60, 20),   # Final path 2
    (3920, 250, 60, 20),   # Final path 3
    (4065, 175, 60, 20),   # Final path 4
    (4210, 400, 60, 20),   # Final path 5
]

# Shape tunnels (x, y, width, height)
tunnels = [
    (360, 255, 130, 30),  # Tunnel sits cleanly on its support

    (1600, 250, 120, 30),   # Zone 2 tunnel (circle-only)

    (2700, 260, 120, 30),   # Zone 4 tunnel 1
    (3050, 260, 120, 30),   # Zone 4 tunnel 2
    (3400, 260, 120, 30),   # Zone 4 tunnel 3
]

# Spikes (on top of tunnel)
spikes = [
    (pygame.Rect(360, 245, 140, 10), "up"),      # Zone 1
    (pygame.Rect(1235, 190, 130, 10), "up"),     # Zone 2

    (pygame.Rect(1800, 205, 500, 10), "down"),   # Zone 3 ceiling

    (pygame.Rect(2500, 160, 1100, 10), "down"),  # Zone 4 ceiling
    (pygame.Rect(2700, 240, 120, 10), "down"),
    (pygame.Rect(3050, 240, 120, 10), "down"),
    (pygame.Rect(3400, 240, 120, 10), "down"),
]

# Lava zone (x, y, width, height)
lava = pygame.Rect(
    200 + 150,        # end of first platform
    HEIGHT - 50,      # ground level
    WIDTH,            # extend to end
    50
)
lava.width = WORLD_WIDTH

# Goal 
goal = pygame.Rect(
    WORLD_WIDTH - WIDTH,  # starts at last screen
    0,                    # top of screen
    WIDTH,                # full screen width
    HEIGHT                # full screen height
)

game_won = False
waiting_to_start = True

# Player settings
player_size = 40
player_x = 100
player_y = HEIGHT - 50 - player_size
player_speed = 5

def reset_player():
    global player_x, player_y, velocity_y
    global current_shape, player_size, player_speed, jump_power
    global camera_x, game_won, waiting_to_start
    global shake_timer
    global death_flash

    death_sfx.play()

    player_x = 100
    player_y = HEIGHT - 50 - player_size
    velocity_y = 0

    current_shape = SQUARE
    player_size = 40
    player_speed = 5
    jump_power = -15

    camera_x = 0
    game_won = False
    waiting_to_start = True   # restart should play immediately
    shake_timer = 10
    death_flash = 8

def draw_neon_square(x, y, size):
    for i in range(6, 0, -1):
        glow = pygame.Surface((size + i*2, size + i*2), pygame.SRCALPHA)
        pygame.draw.rect(
            glow,
            (0, 180, 255, 18),
            glow.get_rect(),
            border_radius=6
        )
        screen.blit(glow, (x - i, y - i))

    pygame.draw.rect(screen, (0, 0, 0), (x, y, size, size), border_radius=6)
    pygame.draw.rect(
        screen,
        (0, 160, 255),
        (x + 4, y + 4, size - 8, size - 8),
        border_radius=4
    )

def draw_neon_circle(x, y, size):
    cx = x + size // 2
    cy = y + size // 2
    r = size // 2

    for i in range(6, 0, -1):
        pygame.draw.circle(screen, (0, 255, 170, 20), (cx, cy), r + i)

    pygame.draw.circle(screen, (0, 0, 0), (cx, cy), r)
    pygame.draw.circle(screen, (0, 255, 170), (cx, cy), r - 4)

def draw_neon_triangle(x, y, size):
    points = [
        (x + size // 2, y),
        (x, y + size),
        (x + size, y + size)
    ]

    # Yellow glow
    for i in range(5, 0, -1):
        glow = [(px, py - i) for px, py in points]
        pygame.draw.polygon(screen, (255, 220, 60, 20), glow)

    # Core
    pygame.draw.polygon(screen, (0, 0, 0), points)

    # Inner neon
    inner = [
        (x + size // 2, y + 6),
        (x + 6, y + size - 6),
        (x + size - 6, y + size - 6)
    ]
    pygame.draw.polygon(screen, (255, 215, 80), inner)

def draw_background(surface, camera_x):
    zone_width = WORLD_WIDTH // len(ZONE_BACKGROUNDS)
    zone_index = min(camera_x // zone_width, len(ZONE_BACKGROUNDS) - 1)

    top, bottom = ZONE_BACKGROUNDS[int(zone_index)]

    for y in range(HEIGHT):
        ratio = y / HEIGHT
        r = int(top[0] * (1 - ratio) + bottom[0] * ratio)
        g = int(top[1] * (1 - ratio) + bottom[1] * ratio)
        b = int(top[2] * (1 - ratio) + bottom[2] * ratio)
        pygame.draw.line(surface, (r, g, b), (0, y), (WIDTH, y))

def draw_parallax_shapes(screen, camera_x):
    for i in range(12):
        x = (i * 400 - camera_x * 0.3) % (WORLD_WIDTH)
        y = 60 + (i % 4) * 90
        w = 180
        h = 12

        pygame.draw.rect(
            screen,
            (255, 255, 255, 18),
            (x - camera_x * 0.3, y, w, h)
        )

class Particle:
    def __init__(self):
        self.reset()

    def reset(self):
        self.x = random.randint(0, WIDTH)
        self.y = random.randint(0, HEIGHT)
        self.speed = random.uniform(0.2, 0.6)
        self.size = random.randint(2, 4)

    def update(self):
        self.y -= self.speed
        if self.y < -10:
            self.y = HEIGHT + 10
            self.x = random.randint(0, WIDTH)

    def draw(self, screen, color):
        surf = pygame.Surface((self.size*2, self.size*2), pygame.SRCALPHA)
        pygame.draw.circle(surf, (*color, 30), (self.size, self.size), self.size)
        screen.blit(surf, (self.x, self.y))

# Shape states
SQUARE = "square"
CIRCLE = "circle"
TRIANGLE = "triangle"
current_shape = SQUARE

velocity_y = 0
gravity = 1
jump_power = -15
on_ground = False
start_time = 0
end_time = 0
elapsed_time = 0
best_time = None

particles = [Particle() for _ in range(35)]

running = True

while running:

    clock.tick_busy_loop(FPS)
    if game_won:
        pass
    draw_background(screen, camera_x)
    # --- ZONE-BASED PARTICLES ---
    zone_width = WORLD_WIDTH // len(ZONE_PARTICLE_COLORS)
    zone_index = int(min(camera_x // zone_width, len(ZONE_PARTICLE_COLORS) - 1))
    particle_color = ZONE_PARTICLE_COLORS[zone_index]

    for p in particles:
        p.update()
        p.draw(screen, particle_color)

    # --- PARALLAX BACKGROUND SHAPES ---
    draw_parallax_shapes(screen, camera_x)

    prev_x = player_x
    prev_y = player_y

    keys = pygame.key.get_pressed()

    # Movement
    if not game_won and not waiting_to_start:
        if keys[pygame.K_a] or keys[pygame.K_LEFT]:
            player_x -= player_speed
        if keys[pygame.K_d] or keys[pygame.K_RIGHT]:
            player_x += player_speed

    player_x = max(0, min(player_x, WORLD_WIDTH - player_size))

    # Gravity
    if not game_won and not waiting_to_start:
        velocity_y += gravity
        player_y += velocity_y

    # Collision
    on_ground = False

    player_rect = pygame.Rect(player_x, player_y, player_size, player_size)

    for tunnel in tunnels:
        tunnel_rect = pygame.Rect(tunnel)

        if not player_rect.colliderect(tunnel_rect):
            continue

        # --- HARD ROOF (ALWAYS BLOCKS UPWARD MOTION) ---
        if velocity_y < 0 and prev_y >= tunnel_rect.bottom:
            # Hit tunnel roof from inside
            player_y = tunnel_rect.bottom
            velocity_y = 0

        # --- HARD FLOOR (ALWAYS BLOCKS FALLING INTO TUNNEL) ---
        elif velocity_y > 0 and prev_y + player_size <= tunnel_rect.top:
            player_y = tunnel_rect.top - player_size
            velocity_y = 0

        # --- SIDE WALLS (SHAPE-BASED) ---
        elif current_shape != CIRCLE:
            if prev_x + player_size <= tunnel_rect.left:
                player_x = tunnel_rect.left - player_size
            elif prev_x >= tunnel_rect.right:
                player_x = tunnel_rect.right

    # Rebuild rect after tunnel collision resolution
    player_rect = pygame.Rect(player_x, player_y, player_size, player_size)

    shake_x = 0
    if shake_timer > 0:
        shake_x = random.randint(-SHAKE_STRENGTH, SHAKE_STRENGTH)
        shake_timer -= 1

    for plat in platforms:
        plat_rect = pygame.Rect(plat)

        if player_rect.colliderect(plat_rect):
            # Calculate overlap on each side
            dx_left = player_rect.right - plat_rect.left
            dx_right = plat_rect.right - player_rect.left
            dy_top = player_rect.bottom - plat_rect.top
            dy_bottom = plat_rect.bottom - player_rect.top

            # Resolve the smallest overlap
            min_overlap = min(dx_left, dx_right, dy_top, dy_bottom)

            if min_overlap == dy_top:
                # Land on platform
                player_y = plat_rect.top - player_size
                velocity_y = 0
                on_ground = True

            elif min_overlap == dy_bottom:
                # Hit head
                player_y = plat_rect.bottom
                velocity_y = 0

            elif min_overlap == dx_left:
                # Hit platform from left
                player_x = plat_rect.left - player_size

            elif min_overlap == dx_right:
                # Hit platform from right
                player_x = plat_rect.right
    
        # --- CAMERA PRESSURE SCROLL ---
    # Camera always moves forward
    if not game_won and not waiting_to_start:
        camera_x += CAMERA_SCROLL_SPEED


    # Player can push camera forward faster
    player_target = player_x - WIDTH // 2
    if player_target > camera_x:
        camera_x += (player_target - camera_x) * CAMERA_LERP

    # Clamp camera
    camera_x = max(0, min(camera_x, WORLD_WIDTH - WIDTH))

    # Lava death
    if player_rect.colliderect(lava):
        reset_player()

    
    # Spike death
    for spike_rect, _ in spikes:
        if player_rect.colliderect(spike_rect):
            reset_player()
            break

    
    # Camera pressure death (instant kill)
    if player_x <= camera_x:
        reset_player()

        
    # Events LAST
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False

        if event.type == pygame.KEYDOWN:

            # Restart from win
            if game_won and event.key == pygame.K_r:
                reset_player()
                continue

            # Start / Resume
            if waiting_to_start:
                waiting_to_start = False
                start_time = pygame.time.get_ticks()

        
        # Jump
        if event.type == pygame.KEYDOWN:
            if (event.key == pygame.K_w or
                event.key == pygame.K_UP) and on_ground:
                velocity_y = jump_power
                jump_sfx.play()
            
            # Shape switching
            if event.key == pygame.K_1:
                prev_size = player_size
                current_shape = SQUARE
                player_size = 40
                player_speed = 5
                jump_power = -15
                player_y -= (player_size - prev_size)
                shape_sfx.play()

            if event.key == pygame.K_2:
                prev_size = player_size
                current_shape = CIRCLE
                player_size = 24
                player_speed = 7
                jump_power = -12
                player_y -= (player_size - prev_size)
                shape_sfx.play()

            if event.key == pygame.K_3:
                prev_size = player_size
                current_shape = TRIANGLE
                player_size = 45
                player_speed = 4
                jump_power = -20
                player_y -= (player_size - prev_size)
                shape_sfx.play()

    for plat in platforms:
        zone_index = int(min(camera_x // zone_width, len(ZONE_GLOW) - 1))
        draw_platform(screen, plat, camera_x, shake_x, ZONE_GLOW[zone_index])

    for tunnel in tunnels:
        draw_tunnel(screen, tunnel, camera_x, shake_x)

    for spike_rect, direction in spikes:
        draw_spikes(screen, spike_rect, direction, camera_x, shake_x)
    
    # Win condition
    if player_rect.colliderect(goal):
        if not game_won:
            end_time = pygame.time.get_ticks()
            elapsed_time = (end_time - start_time) / 1000

            if best_time is None or elapsed_time < best_time:
                best_time = elapsed_time

        game_won = True


    draw_lava(screen, lava, camera_x, shake_x)

    pygame.draw.rect(screen,(255, 215, 0),(goal.x - camera_x + shake_x, goal.y, goal.width, goal.height))

    # Draw player
    # Draw player (NEON STYLE)
    draw_x = player_x - camera_x + shake_x
    draw_y = player_y

    if current_shape == SQUARE:
        draw_neon_square(draw_x, draw_y, player_size)

    elif current_shape == CIRCLE:
        draw_neon_circle(draw_x, draw_y, player_size)

    elif current_shape == TRIANGLE:
        draw_neon_triangle(draw_x, draw_y, player_size)
    
    # Waiting to start
    if waiting_to_start:
        big_font = pygame.font.SysFont(None, 60)
        small_font = pygame.font.SysFont(None, 30)

        title = big_font.render("SHIFT // RUN", True, UI_COLOR)
        prompt = small_font.render("Press any key to start", True, UI_COLOR)

        screen.blit(
            title,
            (WIDTH // 2 - title.get_width() // 2,
            HEIGHT // 2 - 80)
        )

        screen.blit(
            prompt,
            (WIDTH // 2 - prompt.get_width() // 2,
            HEIGHT // 2 - 20)
        )

    # --- WIN SCREEN OVERLAY ---
    if game_won:
        big_font = pygame.font.SysFont(None, 72)
        small_font = pygame.font.SysFont(None, 32)

        win_text = big_font.render("YOU WIN!", True, UI_COLOR)
        restart_text = small_font.render("Press R to Restart", True, UI_COLOR)

        stats_font = pygame.font.SysFont(None, 28)

        time_text = stats_font.render(
            f"Time: {elapsed_time:.2f}s", True, UI_COLOR)

        screen.blit(
            time_text,
            (WIDTH // 2 - time_text.get_width() // 2,
            HEIGHT // 2 + 50)
        )

        if best_time is not None:
            best_text = stats_font.render(
                f"Best: {best_time:.2f}s", True, UI_COLOR)
            screen.blit(
                best_text,
                (WIDTH // 2 - best_text.get_width() // 2,
                HEIGHT // 2 + 110)
            )


        screen.blit(
            win_text,
            (WIDTH // 2 - win_text.get_width() // 2,
            HEIGHT // 2 - 80)
        )

        screen.blit(
            restart_text,
            (WIDTH // 2 - restart_text.get_width() // 2,
            HEIGHT // 2 + 10)
        )
    if death_flash > 0:
        flash = pygame.Surface((WIDTH, HEIGHT))
        flash.set_alpha(120)
        flash.fill((255, 0, 0))
        screen.blit(flash, (0, 0))
        death_flash -= 1

    pygame.display.update()


pygame.quit()
sys.exit()