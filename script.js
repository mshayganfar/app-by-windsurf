class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gridSize = 20;
        this.tileCount = this.canvas.width / this.gridSize;
        
        // Game state
        this.snake = [
            {x: 10, y: 10}
        ];
        this.food = {};
        this.foodDx = 0;
        this.foodDy = 0;
        this.foodMoveCounter = 0;
        this.foodMoveInterval = 3; // Move food every 3 snake moves (slower than snake)
        this.dx = 0;
        this.dy = 0;
        this.score = 0;
        this.highScore = localStorage.getItem('snakeHighScore') || 0;
        this.gameRunning = false;
        this.gamePaused = false;
        
        // Background colors array for dynamic changes
        this.backgroundColors = [
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
            'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
            'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
            'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
            'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
            'linear-gradient(135deg, #ff8a80 0%, #ea6100 100%)',
            'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)'
        ];
        this.currentColorIndex = 0;
        
        // Explosion particles system
        this.explosionParticles = [];
        
        // DOM elements
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('high-score');
        this.finalScoreElement = document.getElementById('final-score');
        this.gameOverElement = document.getElementById('game-over');
        this.startBtn = document.getElementById('start-btn');
        this.pauseBtn = document.getElementById('pause-btn');
        this.restartBtn = document.getElementById('restart-btn');
        
        this.init();
    }
    
    init() {
        this.updateHighScoreDisplay();
        this.generateFood();
        this.setupEventListeners();
        this.draw();
    }
    
    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            if (!this.gameRunning || this.gamePaused) return;
            
            const key = e.key.toLowerCase();
            
            // Prevent reverse direction
            if ((key === 'arrowleft' || key === 'a') && this.dx !== 1) {
                this.dx = -1;
                this.dy = 0;
            } else if ((key === 'arrowup' || key === 'w') && this.dy !== 1) {
                this.dx = 0;
                this.dy = -1;
            } else if ((key === 'arrowright' || key === 'd') && this.dx !== -1) {
                this.dx = 1;
                this.dy = 0;
            } else if ((key === 'arrowdown' || key === 's') && this.dy !== -1) {
                this.dx = 0;
                this.dy = 1;
            }
        });
        
        // Button controls
        this.startBtn.addEventListener('click', () => this.startGame());
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.restartBtn.addEventListener('click', () => this.restartGame());
        
        // Prevent spacebar from scrolling
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                if (this.gameRunning) {
                    this.togglePause();
                }
            }
        });
    }
    
    startGame() {
        if (this.gameRunning) return;
        
        this.gameRunning = true;
        this.gamePaused = false;
        this.startBtn.textContent = 'Running...';
        this.startBtn.disabled = true;
        this.pauseBtn.disabled = false;
        this.gameLoop();
    }
    
    togglePause() {
        if (!this.gameRunning) return;
        
        this.gamePaused = !this.gamePaused;
        this.pauseBtn.textContent = this.gamePaused ? 'Resume' : 'Pause';
        
        if (!this.gamePaused) {
            this.gameLoop();
        }
    }
    
    restartGame() {
        this.snake = [{x: 10, y: 10}];
        this.dx = 0;
        this.dy = 0;
        this.score = 0;
        this.gameRunning = false;
        this.gamePaused = false;
        
        this.updateScore();
        this.generateFood();
        this.gameOverElement.classList.add('hidden');
        
        this.startBtn.textContent = 'Start Game';
        this.startBtn.disabled = false;
        this.pauseBtn.textContent = 'Pause';
        this.pauseBtn.disabled = true;
        
        this.draw();
    }
    
    gameLoop() {
        if (!this.gameRunning || this.gamePaused) return;
        
        setTimeout(() => {
            this.clearCanvas();
            this.moveSnake();
            this.moveFood();
            this.updateExplosionParticles();
            this.drawFood();
            this.drawSnake();
            this.drawExplosionParticles();
            
            if (this.checkCollision()) {
                this.gameOver();
                return;
            }
            
            this.gameLoop();
        }, 150);
    }
    
    clearCanvas() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    moveSnake() {
        const head = {x: this.snake[0].x + this.dx, y: this.snake[0].y + this.dy};
        this.snake.unshift(head);
        
        // Check if food is eaten
        if (head.x === this.food.x && head.y === this.food.y) {
            // Create explosion at food location
            this.createExplosion(this.food.x * this.gridSize + this.gridSize / 2, 
                               this.food.y * this.gridSize + this.gridSize / 2);
            
            this.score += 10;
            this.updateScore();
            this.generateFood();
            this.changeBackgroundColor();
        } else {
            this.snake.pop();
        }
    }
    
    moveFood() {
        // Increment move counter
        this.foodMoveCounter++;
        
        // Only move food every foodMoveInterval frames (slower than snake)
        if (this.foodMoveCounter >= this.foodMoveInterval) {
            this.foodMoveCounter = 0;
            
            // Calculate new position
            let newX = this.food.x + this.foodDx;
            let newY = this.food.y + this.foodDy;
            
            // Check for wall collision and bounce
            if (newX < 0 || newX >= this.tileCount) {
                this.foodDx = -this.foodDx; // Reverse horizontal direction
                newX = this.food.x + this.foodDx;
            }
            if (newY < 0 || newY >= this.tileCount) {
                this.foodDy = -this.foodDy; // Reverse vertical direction
                newY = this.food.y + this.foodDy;
            }
            
            // Check if new position would collide with snake
            const wouldCollideWithSnake = this.snake.some(segment => 
                segment.x === newX && segment.y === newY
            );
            
            if (wouldCollideWithSnake) {
                // Change direction randomly to avoid snake
                const directions = [
                    {dx: 0, dy: -1}, // up
                    {dx: 1, dy: 0},  // right
                    {dx: 0, dy: 1},  // down
                    {dx: -1, dy: 0}  // left
                ];
                const randomDirection = directions[Math.floor(Math.random() * directions.length)];
                this.foodDx = randomDirection.dx;
                this.foodDy = randomDirection.dy;
                
                // Try new position with new direction
                newX = this.food.x + this.foodDx;
                newY = this.food.y + this.foodDy;
                
                // Make sure new position is within bounds
                if (newX >= 0 && newX < this.tileCount && newY >= 0 && newY < this.tileCount) {
                    this.food.x = newX;
                    this.food.y = newY;
                }
            } else {
                // Move to new position
                this.food.x = newX;
                this.food.y = newY;
            }
            
            // Occasionally change direction randomly for more unpredictable movement
            if (Math.random() < 0.1) { // 10% chance each move
                const directions = [
                    {dx: 0, dy: -1}, // up
                    {dx: 1, dy: 0},  // right
                    {dx: 0, dy: 1},  // down
                    {dx: -1, dy: 0}  // left
                ];
                const randomDirection = directions[Math.floor(Math.random() * directions.length)];
                this.foodDx = randomDirection.dx;
                this.foodDy = randomDirection.dy;
            }
        }
    }
    
    drawSnake() {
        this.ctx.fillStyle = '#4ecdc4';
        this.snake.forEach((segment, index) => {
            if (index === 0) {
                // Draw head with different color
                this.ctx.fillStyle = '#2ed573';
            } else {
                this.ctx.fillStyle = '#4ecdc4';
            }
            
            this.ctx.fillRect(
                segment.x * this.gridSize + 1,
                segment.y * this.gridSize + 1,
                this.gridSize - 2,
                this.gridSize - 2
            );
            
            // Add some styling to segments
            this.ctx.strokeStyle = '#ffffff';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(
                segment.x * this.gridSize + 1,
                segment.y * this.gridSize + 1,
                this.gridSize - 2,
                this.gridSize - 2
            );
        });
    }
    
    generateFood() {
        let foodPosition;
        do {
            foodPosition = {
                x: Math.floor(Math.random() * this.tileCount),
                y: Math.floor(Math.random() * this.tileCount)
            };
        } while (this.snake.some(segment => segment.x === foodPosition.x && segment.y === foodPosition.y));
        
        this.food = foodPosition;
        
        // Set random movement direction for the food
        const directions = [
            {dx: 0, dy: -1}, // up
            {dx: 1, dy: 0},  // right
            {dx: 0, dy: 1},  // down
            {dx: -1, dy: 0}  // left
        ];
        const randomDirection = directions[Math.floor(Math.random() * directions.length)];
        this.foodDx = randomDirection.dx;
        this.foodDy = randomDirection.dy;
        this.foodMoveCounter = 0;
    }
    
    drawFood() {
        // Set font for emoji
        this.ctx.font = `${this.gridSize - 2}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        // Draw apple emoji
        this.ctx.fillText(
            '🍎',
            this.food.x * this.gridSize + this.gridSize / 2,
            this.food.y * this.gridSize + this.gridSize / 2
        );
    }
    
    checkCollision() {
        const head = this.snake[0];
        
        // Wall collision
        if (head.x < 0 || head.x >= this.tileCount || head.y < 0 || head.y >= this.tileCount) {
            return true;
        }
        
        // Self collision
        for (let i = 1; i < this.snake.length; i++) {
            if (head.x === this.snake[i].x && head.y === this.snake[i].y) {
                return true;
            }
        }
        
        return false;
    }
    
    gameOver() {
        this.gameRunning = false;
        this.gamePaused = false;
        
        // Update high score
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
            this.updateHighScoreDisplay();
        }
        
        // Show game over screen
        this.finalScoreElement.textContent = this.score;
        this.gameOverElement.classList.remove('hidden');
        
        // Reset button states
        this.startBtn.textContent = 'Start Game';
        this.startBtn.disabled = false;
        this.pauseBtn.textContent = 'Pause';
        this.pauseBtn.disabled = true;
    }
    
    updateScore() {
        this.scoreElement.textContent = this.score;
    }
    
    updateHighScoreDisplay() {
        this.highScoreElement.textContent = this.highScore;
    }
    
    changeBackgroundColor() {
        // Cycle to the next color
        this.currentColorIndex = (this.currentColorIndex + 1) % this.backgroundColors.length;
        
        // Apply the new background color to the body
        document.body.style.background = this.backgroundColors[this.currentColorIndex];
        
        // Add a smooth transition effect
        document.body.style.transition = 'background 0.5s ease-in-out';
    }
    
    createExplosion(x, y) {
        // Create multiple particles for the explosion
        const particleCount = 8;
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3', '#54a0ff'];
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 2 + Math.random() * 3;
            
            this.explosionParticles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 20, // frames to live
                maxLife: 20,
                color: colors[Math.floor(Math.random() * colors.length)],
                size: 3 + Math.random() * 2
            });
        }
    }
    
    updateExplosionParticles() {
        // Update all particles
        for (let i = this.explosionParticles.length - 1; i >= 0; i--) {
            const particle = this.explosionParticles[i];
            
            // Update position
            particle.x += particle.vx;
            particle.y += particle.vy;
            
            // Apply slight gravity and friction
            particle.vy += 0.1;
            particle.vx *= 0.98;
            particle.vy *= 0.98;
            
            // Decrease life
            particle.life--;
            
            // Remove dead particles
            if (particle.life <= 0) {
                this.explosionParticles.splice(i, 1);
            }
        }
    }
    
    drawExplosionParticles() {
        this.explosionParticles.forEach(particle => {
            // Calculate alpha based on remaining life
            const alpha = particle.life / particle.maxLife;
            
            this.ctx.save();
            this.ctx.globalAlpha = alpha;
            this.ctx.fillStyle = particle.color;
            
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.restore();
        });
    }
    
    draw() {
        this.clearCanvas();
        this.drawFood();
        this.drawSnake();
        this.drawExplosionParticles();
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});
