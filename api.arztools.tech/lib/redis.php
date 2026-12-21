<?php

class RedisCache {
    private static $instance = null;
    private static bool $connected = false;
    
    public static function getInstance() {
        if (self::$instance === null) {
            try {
                if (!class_exists('Redis')) {
                    error_log('[Redis] Расширение Redis не установлено');
                    return null;
                }
                
                $redisClass = 'Redis';
                $redisInstance = new $redisClass();
                self::$instance = $redisInstance;
                self::$connected = self::$instance->connect(REDIS_ADDR, REDIS_PORT);
                
                if (self::$connected) {
                    $auth = self::$instance->auth(REDIS_PASS);
                    if (!$auth) {
                        error_log('[Redis] Ошибка аутентификации');
                        self::$connected = false;
                        self::$instance = null;
                        return null;
                    }
                } else {
                    error_log('[Redis] Не удалось подключиться к Redis');
                    self::$instance = null;
                    return null;
                }
            } catch (Exception $e) {
                error_log('[Redis] Ошибка подключения: ' . $e->getMessage());
                self::$instance = null;
                self::$connected = false;
                return null;
            }
        }
        
        return self::$connected ? self::$instance : null;
    }
    
    public static function get(string $key): mixed {
        $redis = self::getInstance();
        if ($redis === null) {
            return null;
        }
        
        try {
            $data = $redis->get($key);
            if ($data === false) {
                return null;
            }
            
            $decoded = json_decode($data, true);
            return $decoded !== null ? $decoded : $data;
        } catch (Exception $e) {
            error_log('[Redis] Ошибка получения данных: ' . $e->getMessage());
            return null;
        }
    }

    public static function set(string $key, mixed $value, int $ttl = 86400): bool {
        $redis = self::getInstance();
        if ($redis === null) {
            return false;
        }
        
        try {
            if (!is_string($value)) {
                $value = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            }
            
            return $redis->setex($key, $ttl, $value);
        } catch (Exception $e) {
            error_log('[Redis] Ошибка сохранения данных: ' . $e->getMessage());
            return false;
        }
    }
    
    public static function delete(string $key): bool {
        $redis = self::getInstance();
        if ($redis === null) {
            return false;
        }
        
        try {
            return $redis->del($key) > 0;
        } catch (Exception $e) {
            error_log('[Redis] Ошибка удаления данных: ' . $e->getMessage());
            return false;
        }
    }
    
    public static function exists(string $key): bool {
        $redis = self::getInstance();
        if ($redis === null) {
            return false;
        }
        
        try {
            return $redis->exists($key) > 0;
        } catch (Exception $e) {
            error_log('[Redis] Ошибка проверки существования: ' . $e->getMessage());
            return false;
        }
    }
    
    public static function ttl(string $key): ?int {
        $redis = self::getInstance();
        if ($redis === null) {
            return null;
        }
        
        try {
            $ttl = $redis->ttl($key);
            return $ttl >= 0 ? $ttl : null;
        } catch (Exception $e) {
            error_log('[Redis] Ошибка получения TTL: ' . $e->getMessage());
            return null;
        }
    }

    public static function isConnected(): bool {
        return self::$connected && self::$instance !== null;
    }
}

