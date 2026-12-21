<?php
$users = $_POST['users'];
$type = $_POST['request_type'];
$start_date = $_POST['start_date'];
$end_date = $_POST['end_date'];
$ip_address = $_POST['ip_address'];

if (!$users) {
    arz_post_exit('Укажите пользователя, запросы которого необходимо посмотреть.');
}



$query = "SELECT * FROM `arizona_auth`.`site_logs` WHERE (auth = :user OR login = :user)";
$params = array(':user' => $users);

if (!empty($type)) {
    $query .= " AND request_method = :type";
    $params[':type'] = $type;
}
if (!empty($start_date)) {
    $query .= " AND date >= :start_date";
    $params[':start_date'] = $start_date;
}
if (!empty($end_date)) {
    $query .= " AND date <= :end_date";
    $params[':end_date'] = $end_date;
}
if (!empty($ip_address)) {
    $query .= " AND ip = :ip_address";
    $params[':ip_address'] = $ip_address;
}



$stmt = $DB->prepare($query);
$stmt->execute($params);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

$html = '';


if (!empty($rows)) {
    $html = '<div class="mt-4">';
    $html .= '<table id="sessionTable" class="table align-middle table-striped table-row-dashed gy-5 gs-7">';
    $html .= '<thead>';
    $html .= '<tr>';
    $html .= '<th>ID действия</th>';
    $html .= '<th>Пользователь</th>';
    $html .= '<th>Тип действия</th>';
    $html .= '<th>Действие</th>';
    $html .= '<th>Массив полезной нагрузки</th>';
    $html .= '<th>Массив информации о пользователе</th>';
    $html .= '<th>IP</th>';
    $html .= '<th>Дата</th>';
    $html .= '</tr>';
    $html .= '</thead>';
    $html .= '<tbody>';

    foreach ($rows as $row) {
        $decrypted_post_array = $row['request_uri'] == '/api/edit-password' || $row['request_uri'] == '/api/login' ? 'зашифровано' : DecryptString($row['post_array']);
        $decrypted_get_array = DecryptString($row['get_array']);
        $user_info = $row['user_info'];

        $html .= '<tr>';
        $html .= '<td>' . $row['id'] . '</td>';
        $html .= '<td><a href="/profile?id=' . $row['auth'] . '">' . $row['login'] . '</a></td>';
        $html .= '<td><a onclick="alert(\'IP: ' . $row['ip'] . '\');">' . $row['request_method'] . '</a></td>';
        $html .= '<td>' . $row['request_uri'] . '</td>';
        if ($row['request_method'] === 'POST') {
            $html .= '<td>' . $decrypted_post_array . '</td>';
        } elseif ($row['request_method'] === 'GET') {
            $html .= '<td>' . $decrypted_get_array . '</td>';
        }
        $html .= '<td><a href="#" class="user-info-toggle">Раскрыть</a><div class="user-info" style="display:none;">' . $user_info . '</div></td>';
        $html .= '<td>' . $row['ip'] . '</td>';
        $html .= '<td>' . $row['date'] . '</td>';
        $html .= '</tr>';
    }

    $html .= '</tbody>';
    $html .= '</table>';
    $html .= '</div>';
}
echo $html;
?>

<script>
    $('#sessionTable tbody').on('click', '.user-info-toggle', function (e) {
        e.preventDefault();
        var userInfoContainer = $(this).closest('td').find('.user-info');
        userInfoContainer.toggle();
        if (userInfoContainer.is(':visible')) {
            $(this).text('Закрыть');
        } else {
            $(this).text('Раскрыть');
        }
    });
</script>