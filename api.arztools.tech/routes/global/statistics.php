<?php
$query = "SELECT 
    CASE 
        WHEN server < 200 THEN 'arizona'
        WHEN server < 700 THEN 'rodina'
        WHEN server < 2200 THEN 'five'
    END AS server_name,
    COUNT(*) AS online
FROM 
    users
WHERE 
    updated >= NOW() - INTERVAL 5 MINUTE
GROUP BY 
    server_name

UNION ALL

SELECT 
    'total' AS server_name,
    COUNT(*) AS online
FROM 
    arizona_auth.users
WHERE
    vk_id IS NOT NULL AND
    ds_id IS NOT NULL
";

$data = [
    "users_count" => 0,
    "online" => 0,
    "online_detailed" => [
        "arizona" => 0,
        "rodina" => 0,
        "five" => 0
    ]
];

R::selectDatabase("arizona_tools");
$result = R::getAll($query);

foreach ($result as $project) {
    if ($project["server_name"] === "total") {
        $data["users_count"] = $project["online"];
        continue;
    }

    $data["online"] += $project["online"];
    $data["online_detailed"][$project["server_name"]] = $project["online"];
}

sendResponse(true, 0, "ok", $data);