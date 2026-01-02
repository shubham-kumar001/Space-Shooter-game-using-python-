import numpy as np
from enum import Enum
import random
from dataclasses import dataclass
from typing import List, Dict
import math

class EnemyType(Enum):
    SCOUT = "scout"
    FIGHTER = "fighter"
    BOMBER = "bomber"
    CARRIER = "carrier"
    BOSS = "boss"

class BehaviorState(Enum):
    PATROLLING = "patrolling"
    ATTACKING = "attacking"
    EVADING = "evading"
    FORMATION = "formation"
    BOSS_SPECIAL = "boss_special"

@dataclass
class Enemy:
    id: str
    type: EnemyType
    position: dict
    velocity: dict
    health: int
    max_health: int
    behavior: BehaviorState
    target: dict = None
    waypoints: List[dict] = None
    attack_cooldown: float = 0
    special_ability_ready: bool = False
    difficulty_modifier: float = 1.0

class AIController:
    def __init__(self):
        self.behavior_trees = self._create_behavior_trees()
        self.formation_patterns = self._create_formation_patterns()
        self.boss_abilities = self._create_boss_abilities()
    
    def generate_enemy_wave(self, count: int, level: int, difficulty: str) -> List[Enemy]:
        enemies = []
        difficulty_multiplier = self._get_difficulty_multiplier(difficulty)
        
        for i in range(count):
            enemy_type = self._select_enemy_type(level)
            position = self._calculate_spawn_position(i, count)
            
            enemy = Enemy(
                id=f"enemy_{level}_{i}_{random.randint(1000, 9999)}",
                type=enemy_type,
                position=position,
                velocity=self._get_initial_velocity(enemy_type),
                health=self._calculate_health(enemy_type, level, difficulty_multiplier),
                max_health=self._calculate_health(enemy_type, level, difficulty_multiplier),
                behavior=BehaviorState.PATROLLING,
                difficulty_modifier=difficulty_multiplier
            )
            
            enemies.append(enemy)
        
        return enemies
    
    def update_enemies(self, enemies: List[Enemy], player_position=None):
        for enemy in enemies:
            self._update_enemy_behavior(enemy, player_position)
            self._apply_movement(enemy)
            self._update_attacks(enemy)
    
    def _update_enemy_behavior(self, enemy: Enemy, player_position):
        if enemy.type == EnemyType.BOSS:
            self._update_boss_behavior(enemy, player_position)
        elif enemy.type == EnemyType.CARRIER:
            self._update_carrier_behavior(enemy)
        else:
            self._update_standard_behavior(enemy, player_position)
    
    def _update_boss_behavior(self, enemy: Enemy, player_position):
        # Boss AI with multiple phases
        health_percentage = enemy.health / enemy.max_health
        
        if health_percentage > 0.7:
            # Phase 1: Ranged attacks
            enemy.behavior = BehaviorState.PATROLLING
            if random.random() < 0.1:
                enemy.special_ability_ready = True
        elif health_percentage > 0.3:
            # Phase 2: Summon minions
            enemy.behavior = BehaviorState.BOSS_SPECIAL
            if enemy.special_ability_ready:
                self._trigger_boss_ability(enemy, "summon_minions")
                enemy.special_ability_ready = False
        else:
            # Phase 3: Rage mode
            enemy.behavior = BehaviorState.ATTACKING
            enemy.velocity = {
                'x': enemy.velocity['x'] * 1.5,
                'y': enemy.velocity['y'] * 1.5
            }
    
    def _update_standard_behavior(self, enemy: Enemy, player_position):
        if player_position:
            distance = self._calculate_distance(enemy.position, player_position)
            
            if distance < 200:  # Close range
                if enemy.type == EnemyType.BOMBER:
                    enemy.behavior = BehaviorState.ATTACKING
                else:
                    enemy.behavior = BehaviorState.EVADING
            elif distance < 500:  # Medium range
                enemy.behavior = BehaviorState.ATTACKING
                enemy.target = player_position
            else:  # Long range
                enemy.behavior = BehaviorState.PATROLLING
                if not enemy.waypoints:
                    enemy.waypoints = self._generate_patrol_waypoints(enemy.position)
    
    def _apply_movement(self, enemy: Enemy):
        if enemy.behavior == BehaviorState.PATROLLING:
            self._follow_waypoints(enemy)
        elif enemy.behavior == BehaviorState.ATTACKING and enemy.target:
            self._move_towards_target(enemy, enemy.target)
        elif enemy.behavior == BehaviorState.EVADING:
            self._evade_movement(enemy)
        elif enemy.behavior == BehaviorState.FORMATION:
            self._formation_movement(enemy)
    
    def _move_towards_target(self, enemy: Enemy, target: dict):
        dx = target['x'] - enemy.position['x']
        dy = target['y'] - enemy.position['y']
        distance = math.sqrt(dx*dx + dy*dy)
        
        if distance > 0:
            speed = 2 * enemy.difficulty_modifier
            enemy.position['x'] += (dx / distance) * speed
            enemy.position['y'] += (dy / distance) * speed
    
    def _evade_movement(self, enemy: Enemy):
        # Add some randomness to evasion
        enemy.position['x'] += enemy.velocity['x'] + random.uniform(-1, 1)
        enemy.position['y'] += enemy.velocity['y'] + random.uniform(-1, 1)
    
    def _follow_waypoints(self, enemy: Enemy):
        if enemy.waypoints:
            target = enemy.waypoints[0]
            dx = target['x'] - enemy.position['x']
            dy = target['y'] - enemy.position['y']
            distance = math.sqrt(dx*dx + dy*dy)
            
            if distance < 10:
                enemy.waypoints.pop(0)
                if not enemy.waypoints:
                    enemy.waypoints = self._generate_patrol_waypoints(enemy.position)
            else:
                speed = 1 * enemy.difficulty_modifier
                enemy.position['x'] += (dx / distance) * speed
                enemy.position['y'] += (dy / distance) * speed
    
    def _update_attacks(self, enemy: Enemy):
        if enemy.attack_cooldown > 0:
            enemy.attack_cooldown -= 1
        
        if enemy.behavior == BehaviorState.ATTACKING and enemy.attack_cooldown <= 0:
            attack_pattern = self._get_attack_pattern(enemy.type)
            enemy.attack_cooldown = attack_pattern['cooldown']
    
    def _get_attack_pattern(self, enemy_type: EnemyType):
        patterns = {
            EnemyType.SCOUT: {'cooldown': 60, 'damage': 10, 'pattern': 'single'},
            EnemyType.FIGHTER: {'cooldown': 45, 'damage': 15, 'pattern': 'double'},
            EnemyType.BOMBER: {'cooldown': 90, 'damage': 30, 'pattern': 'area'},
            EnemyType.CARRIER: {'cooldown': 120, 'damage': 20, 'pattern': 'swarm'}
        }
        return patterns.get(enemy_type, {'cooldown': 60, 'damage': 10, 'pattern': 'single'})
    
    def _select_enemy_type(self, level: int) -> EnemyType:
        weights = [
            (EnemyType.SCOUT, max(0.5, 1.0 - level * 0.1)),
            (EnemyType.FIGHTER, min(0.8, 0.3 + level * 0.1)),
            (EnemyType.BOMBER, min(0.4, 0.1 + level * 0.05)),
            (EnemyType.CARRIER, min(0.2, 0.05 + level * 0.02)),
            (EnemyType.BOSS, 0.01 if level % 5 == 0 else 0)
        ]
        
        total = sum(w for _, w in weights)
        r = random.uniform(0, total)
        upto = 0
        
        for enemy_type, weight in weights:
            if upto + weight >= r:
                return enemy_type
            upto += weight
        
        return EnemyType.SCOUT
    
    def _calculate_spawn_position(self, index: int, total: int) -> dict:
        # Spawn enemies in a semi-circle formation
        angle = (index / total) * math.pi
        radius = 400
        
        return {
            'x': 400 + math.cos(angle) * radius,
            'y': -100 + math.sin(angle) * radius * 0.5
        }
    
    def _get_initial_velocity(self, enemy_type: EnemyType) -> dict:
        base_speed = {
            EnemyType.SCOUT: 3,
            EnemyType.FIGHTER: 2.5,
            EnemyType.BOMBER: 1.5,
            EnemyType.CARRIER: 1,
            EnemyType.BOSS: 0.5
        }
        
        speed = base_speed.get(enemy_type, 2)
        return {'x': 0, 'y': speed}
    
    def _calculate_health(self, enemy_type: EnemyType, level: int, difficulty_multiplier: float) -> int:
        base_health = {
            EnemyType.SCOUT: 50,
            EnemyType.FIGHTER: 100,
            EnemyType.BOMBER: 200,
            EnemyType.CARRIER: 500,
            EnemyType.BOSS: 2000
        }
        
        return int(base_health.get(enemy_type, 50) * (1 + level * 0.2) * difficulty_multiplier)
    
    def _get_difficulty_multiplier(self, difficulty: str) -> float:
        multipliers = {
            'easy': 0.7,
            'normal': 1.0,
            'hard': 1.5,
            'insane': 2.5
        }
        return multipliers.get(difficulty, 1.0)
    
    def _calculate_distance(self, pos1: dict, pos2: dict) -> float:
        return math.sqrt((pos1['x'] - pos2['x'])**2 + (pos1['y'] - pos2['y'])**2)
    
    def _generate_patrol_waypoints(self, start_pos: dict) -> List[dict]:
        waypoints = []
        for i in range(3):
            waypoints.append({
                'x': start_pos['x'] + random.uniform(-200, 200),
                'y': start_pos['y'] + random.uniform(50, 200)
            })
        return waypoints
    
    def _trigger_boss_ability(self, enemy: Enemy, ability: str):
        abilities = {
            'summon_minions': lambda: self._summon_minions(enemy),
            'laser_beam': lambda: self._fire_laser_beam(enemy),
            'shockwave': lambda: self._create_shockwave(enemy)
        }
        
        if ability in abilities:
            abilities[ability]()
    
    def _summon_minions(self, enemy: Enemy):
        # Create mini-enemies around the boss
        for i in range(4):
            angle = (i / 4) * 2 * math.pi
            minion_pos = {
                'x': enemy.position['x'] + math.cos(angle) * 100,
                'y': enemy.position['y'] + math.sin(angle) * 100
            }
            # Add minion to game state
    
    def _create_behavior_trees(self):
        return {
            EnemyType.SCOUT: self._create_scout_tree(),
            EnemyType.FIGHTER: self._create_fighter_tree(),
            EnemyType.BOMBER: self._create_bomber_tree()
        }
    
    def _create_scout_tree(self):
        # Simple behavior tree for scout enemies
        def scout_tree(enemy, player_pos):
            if self._calculate_distance(enemy.position, player_pos) < 100:
                return "evade"
            elif enemy.health < enemy.max_health * 0.3:
                return "retreat"
            else:
                return "patrol"
        
        return scout_tree
    
    def _create_formation_patterns(self):
        return {
            'v_formation': self._create_v_formation(),
            'diamond': self._create_diamond_formation(),
            'line': self._create_line_formation()
        }
    
    def _create_boss_abilities(self):
        return {
            'phase1': ['laser_beam', 'missile_barrage'],
            'phase2': ['summon_minions', 'shield_generation'],
            'phase3': ['rage_mode', 'nova_explosion']
        }