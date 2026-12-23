<?php
function zenoDb(): PDO {
    return new PDO('mysql:host=127.0.0.1;dbname=arizona_admins;charset=utf8mb4', 'zeno',
        getenv('DB_PASSWORD'), [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
}

function zenoQuery(PDO $db, string $sql, array $params = []): PDOStatement {
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}
