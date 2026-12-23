<?php

class GitInfo {
    private static function getGitDir(): string {
        $current_dir = __DIR__;
        while ($current_dir !== '/' && $current_dir !== '') {
            if (is_dir($current_dir . '/.git')) {
                return $current_dir . '/.git';
            }
            if ($current_dir === dirname($current_dir)) break;
            $current_dir = dirname($current_dir);
        }
        return '';
    }

    private static function readGitFile(string $path): string {
        $git_dir = self::getGitDir();
        if (!$git_dir) {
            return '';
        }
        
        $file_path = $git_dir . '/' . $path;
        if (!file_exists($file_path)) {
            return '';
        }
        
        return trim(file_get_contents($file_path));
    }

    private static function getHeadCommit(): string {
        $head_content = self::readGitFile('HEAD');
        if (strpos($head_content, 'ref:') === 0) {
            $ref = trim(substr($head_content, 5));
            return self::readGitFile($ref);
        }
        return $head_content;
    }

    private static function getCommitInfo(string $commit_hash): array {
        $git_dir = self::getGitDir();
        if (!$git_dir) {
            return ['hash' => '', 'date' => ''];
        }
        
        $object_path = $git_dir . '/objects/' . substr($commit_hash, 0, 2) . '/' . substr($commit_hash, 2);
        if (!file_exists($object_path)) {
            return ['hash' => '', 'date' => ''];
        }
        
        $commit_info = file_get_contents($object_path);
        if (!$commit_info) {
            return ['hash' => '', 'date' => ''];
        }
        
        $commit_info = zlib_decode($commit_info);
        if (!$commit_info) {
            return ['hash' => '', 'date' => ''];
        }

        $lines = explode("\n", $commit_info);
        $date = '';

        foreach ($lines as $line) {
            if (strpos($line, 'author ') === 0) {
                if (preg_match('/author .+ <.+> (\d+) ([+-]\d{4})/', $line, $matches)) {
                    $timestamp = $matches[1];
                    $timezone = $matches[2];
                    try {
                        $date_obj = new \DateTime('@' . $timestamp);
                        $date_obj->setTimezone(new \DateTimeZone($timezone));
                        $date = $date_obj->format('Y-m-d H:i:s');
                    } catch (\Exception $e) {
                        $date = '';
                    }
                }
                break;
            }
        }

        return ['hash' => $commit_hash, 'date' => $date];
    }

    public static function commit_hash(bool $is_short = false): string {
        $commit_hash = self::getHeadCommit();
        if (!$commit_hash) {
            $commit_hash = trim(shell_exec("git log -n1 --pretty=format:%H HEAD 2>/dev/null") ?: '');
        }
        
        if (!$commit_hash) {
            return "N/A";
        }
        
        return $is_short ? substr($commit_hash, 0, 7) : $commit_hash;
    }

    public static function commit_date(): string {
        $commit_hash = self::getHeadCommit();
        $date = '';
        
        if ($commit_hash) {
            $info = self::getCommitInfo($commit_hash);
            $date = $info['date'];
        }
        
        if (!$date) {
            $raw_date = trim(shell_exec("git log -n1 --pretty=format:%ci HEAD 2>/dev/null") ?: '');
            if ($raw_date) {
                try {
                    $commit_date = new \DateTime($raw_date);
                    $date = $commit_date->format("Y-m-d H:i:s");
                } catch (\Exception $e) {
                    $date = '';
                }
            }
        }
        
        return $date ?: "N/A";
    }
}