from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

SKIN_CONFIGS = [
    {
        "name": "default",
        "display_name": "默认皮肤",
        "colors": [("#667eea", "#764ba2"), ("#4a5568", "#2d3748")],
        "emoji": "👤"
    },
    {
        "name": "warrior",
        "display_name": "战士皮肤",
        "colors": [("#f093fb", "#f5576c"), ("#c53030", "#742a2a")],
        "emoji": "⚔️"
    },
    {
        "name": "mage",
        "display_name": "法师皮肤",
        "colors": [("#4facfe", "#00f2fe"), ("#2b6cb0", "#1a365d")],
        "emoji": "🔮"
    },
    {
        "name": "assassin",
        "display_name": "刺客皮肤",
        "colors": [("#43e97b", "#38f9d7"), ("#276749", "#1a202c")],
        "emoji": "🗡️"
    },
    {
        "name": "legendary",
        "display_name": "传说皮肤",
        "colors": [("#fa709a", "#fee140"), ("#744210", "#2a4365")],
        "emoji": "👑"
    }
]

def create_gradient(size, colors):
    width, height = size
    img = Image.new('RGB', size)
    draw = ImageDraw.Draw(img)
    
    for y in range(height):
        ratio = y / height
        r = int(colors[0][0] + (colors[1][0] - colors[0][0]) * ratio)
        g = int(colors[0][1] + (colors[1][1] - colors[0][1]) * ratio)
        b = int(colors[0][2] + (colors[1][2] - colors[1][2]) * ratio)
        draw.line([(0, y), (width, y)], fill=(r, g, b))
    
    return img

def hex_to_rgb(hex_color):
    h = hex_color.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def draw_rounded_rect(draw, x, y, w, h, radius, fill=None, outline=None, width=2):
    if fill:
        draw.rounded_rectangle([x, y, x + w, y + h], radius, fill=fill)
    if outline:
        draw.rounded_rectangle([x, y, x + w, y + h], radius, outline=outline, width=width)

def create_skin_image(config):
    width, height = 400, 500
    img = Image.new('RGB', (width, height), '#1a1a2e')
    draw = ImageDraw.Draw(img)
    
    bg_color1 = hex_to_rgb(config["colors"][0][0])
    bg_color2 = hex_to_rgb(config["colors"][0][1])
    bg = create_gradient((width, height), (bg_color1, bg_color2))
    
    alpha = Image.new('L', (width, height), 0)
    alpha_draw = ImageDraw.Draw(alpha)
    alpha_draw.ellipse([width//2 - 200, height//2 - 250, width//2 + 200, height//2 + 250], fill=100)
    img.paste(bg, (0, 0), alpha)
    
    center_x = width // 2
    center_y = height // 2 - 20
    
    body_color = hex_to_rgb(config["colors"][0][0])
    outline_color = hex_to_rgb(config["colors"][0][1])
    
    draw.ellipse([center_x - 45, center_y - 140, center_x + 45, center_y - 50], 
                 fill=body_color, outline=outline_color, width=5)
    
    eye_color = hex_to_rgb(config["colors"][0][1])
    draw.ellipse([center_x - 20, center_y - 105, center_x - 10, center_y - 95], fill=eye_color)
    draw.ellipse([center_x + 10, center_y - 105, center_x + 20, center_y - 95], fill=eye_color)
    
    draw_rounded_rect(draw, center_x - 50, center_y - 60, 100, 130, 20, 
                      fill=body_color, outline=outline_color, width=5)
    
    accent_color = hex_to_rgb(config["colors"][0][1])
    draw_rounded_rect(draw, center_x - 40, center_y - 40, 80, 8, 4, fill=accent_color)
    draw_rounded_rect(draw, center_x - 40, center_y - 15, 80, 8, 4, fill=accent_color)
    
    draw_rounded_rect(draw, center_x - 85, center_y - 60, 30, 90, 15,
                      fill=body_color, outline=outline_color, width=5)
    draw_rounded_rect(draw, center_x + 55, center_y - 60, 30, 90, 15,
                      fill=body_color, outline=outline_color, width=5)
    
    draw_rounded_rect(draw, center_x - 50, center_y + 55, 40, 80, 15,
                      fill=body_color, outline=outline_color, width=5)
    draw_rounded_rect(draw, center_x + 10, center_y + 55, 40, 80, 15,
                      fill=body_color, outline=outline_color, width=5)
    
    try:
        font = ImageFont.truetype("seguiemj.ttf", 60)
    except:
        try:
            font = ImageFont.truetype("arial.ttf", 60)
        except:
            font = ImageFont.load_default()
    
    draw.text((center_x, 40), config["emoji"], fill='white', font=font, anchor="mt")
    
    try:
        name_font = ImageFont.truetype("msyh.ttc", 28)
    except:
        try:
            name_font = ImageFont.truetype("arial.ttf", 28)
        except:
            name_font = ImageFont.load_default()
    
    draw.text((center_x, height - 50), config["display_name"], fill='white', 
              font=name_font, anchor="ms")
    
    output_path = os.path.join(SCRIPT_DIR, f"{config['name']}.png")
    img.save(output_path, 'PNG')
    print(f"Created: {output_path}")

def main():
    print("Generating sample skin images...")
    for config in SKIN_CONFIGS:
        create_skin_image(config)
    print("Done! All sample images generated.")

if __name__ == "__main__":
    main()
