<?php
$_CONFIG['auth']['database'] = array(
    'host' => 'localhost',
    'base' => 'arizona_auth',
    'user' => DB_USER,
    'password' => DB_PASS
);

$_CONFIG['auth']['config'] = array(
    'app' => 'auth',
    'app_name' => 'Система авторизации',
    'server_settings' => false
);

$_CONFIG['auth']['staff'] = [
    ['Roy', 'Алексей', 'royshelby', '/app/design/avatars/roy.jpg'],
    ['Cosmo', 'Александр', 'cosui', '/app/design/avatars/cosmo.jpg'],
    ['LUXFERO', 'Кирилл', 'luxfero', '/app/design/avatars/luxfero.jpg'],
    ['Elvis', 'Никита', 'kotoriyes', '/app/design/avatars/elvis.gif'],
    ['BostKing102', 'Михаил', 'maestro_98', '/app/design/avatars/misha.png'],
    ['Rice', 'Дмитрий', 'xkelling', '/app/design/avatars/rice.jpg'],
    ['Vannozzo', 'Даниил', 'tksbaev', '/app/design/avatars/vanozzo.png'],
    ['Vikusha', 'Виктория', 'v.shakhlai', '/app/design/avatars/vika.png']
];

$_CONFIG['auth']['menu'] = array(
    'profile' => array(
        'ru' => 'Профиль',
        'icon' => 'fa fa-user',
        'link' => '/profile'
    )
);

$_CONFIG['auth']['functions'] = [];

$_CONFIG['auth']['functions']['parseLog'] = function ($type = null, $data = null) {
    $data = json_decode($data, true);
    $action_string = "";

    switch ($type) {
        case 'generate_key':
            return 'Ключ привязки к <strong class="text-gray-500">Arizona Tools</strong> успешно изменен, привязанные аккаунты отвязаны';
        case 'discord_connection':
            return 'Пользователь привязал сервис (discord) <strong class="text-gray-500">@' . $data['data']['new_tag'] . '</strong> к аккаунту';
        case 'vk_connection':
            return 'Пользователь привязал сервис (vk) <strong class="text-gray-500">ID-' . $data['data']['new_id'] . '</strong> к аккаунту';
        case 'edit_password':
            return 'Пользователь успешно сменил пароль на аккаунте';
        case 'edit_login':
            if (!$data['data']['old'])
                return 'Пользователь установил новый логин <strong class="text-gray-500">' . $data['data']['new'] . '</strong> на аккаунт';
            return 'Пользователь изменил логин с <strong class="text-gray-500">' . $data['data']['old'] . '</strong> на <strong class="text-gray-500">' . $data['data']['new'] . '</strong>';
        case 'unlinked_tools':
            return 'Пользователь отвязал Arizona Tools с аккаунта ' . ($data['data']['nick']) . 'на сервере №' . ($data['data']['game_server']);
        case 'untie_service':
            return 'Пользователь отвязал сервис (' . $data['data']['type'] . ') от аккаунта';
        case 'deactivate_account':
            return 'Пользователь деактивирован';
        case 'custom_code':
            return 'Администрация изменила пользователю ключ на кастомный';
        default:
            return 'Действие <strong class="text-gray-500">' . $type . '</strong> не отформатировано, т.к его тип неизвестен';
    }
};

$_CONFIG['auth']['api']['methods'] = array(
    'get_code' => [
        'ru' => 'Получение кода Arizona Tools',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [
            'user' => [
                'type' => 'int',
                'required' => false,
                'max_length' => 32,
                'ru' => 'ID Пользователя'
            ]
        ],
        'is_staff' => false
    ],
    'untie_tools' => [
        'ru' => 'Отвязка аккаунта Arizona Tools',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [
            'id' => [
                'type' => 'int',
                'required' => true,
                'max_length' => 32,
                'ru' => 'Идентификатор аккаунта'
            ]
        ]
    ],
    'untie_service' => [
        'ru' => 'Отвязка сервиса от аккаунта',
        'category' => 'action',
        'type' => 'none',
        'params' => [
            'type' => [
                'type' => 'string',
                'required' => true,
                'max_length' => 255,
                'ru' => 'Тип сервиса'
            ],
            'profile' => [
                'type' => 'int',
                'required' => true,
                'max_length' => 32,
                'ru' => 'Идентификатор аккаунта'
            ]
        ]
    ],
    'deactivate_account' => [
        'ru' => 'Деактивация аккаунта',
        'category' => 'action',
        'type' => 'none',
        'params' => [
            'id' => [
                'type' => 'int',
                'required' => true,
                'max_length' => 255,
                'ru' => 'Идентификатор аккаунта'
            ]
        ]
    ],
    'delete_entry' => [
        'ru' => 'Удаление записи',
        'category' => 'action',
        'type' => 'none',
        'params' => [
            'id' => [
                'type' => 'int',
                'required' => true,
                'max_length' => 32,
                'ru' => 'ID записи для удаления'
            ]
        ]
    ],
    'delete_session' => [
        'ru' => 'Удаление сессии',
        'category' => 'action',
        'type' => 'none',
        'params' => [
            'id' => [
                'type' => 'int',
                'required' => true,
                'max_length' => 32,
                'ru' => 'ID сессии для удаления'
            ]
        ]
    ],
    'code_update' => [
        'ru' => 'Обновление кода Arizona Tools',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [],
        'is_staff' => false
    ],
    'filter_actions' => [
        'ru' => 'Фильтры',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [
            'users' => [
                'type' => 'string',
                'required' => false,
                'max_length' => 255,
                'ru' => 'Пользователь'
            ],
            'request_type' => [
                'type' => 'string',
                'required' => false,
                'max_length' => 255,
                'ru' => 'Тип запроса'
            ],
            'start_date' => [
                'type' => 'string',
                'required' => false,
                'max_length' => 255,
                'ru' => 'Дата начала'
            ],
            'end_date' => [
                'type' => 'string',
                'required' => false,
                'max_length' => 255,
                'ru' => 'Дата конца'
            ],
            'ip_address' => [
                'type' => 'string',
                'required' => false,
                'max_length' => 255,
                'ru' => 'IP-адрес'
            ]
        ],
        'is_staff' => true
    ],
    'users' => [
        'ru' => 'Список пользователей',
        'category' => 'form-table',
        'type' => 'none',
        'params' => [],
        'is_staff' => true
    ],
    'custom_code' => [
        'ru' => 'Изменение ключа',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [
            'code' => [
                'type' => 'string',
                'required' => true,
                'min_length' => 20,
                'max_length' => 20,
                'ru' => 'Ключ'
            ],
            'user' => [
                'type' => 'number',
                'required' => true,
                'ru' => 'Пользователь',
                'max_length' => 255
            ]
        ],
        'is_staff' => true
    ],
    'edit-password' => [
        'ru' => 'Смена пароля',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [
            'password' => [
                'type' => 'string',
                'max_length' => 64,
                'required' => true,
                'ru' => 'Новый пароль'
            ],
            'login' => [
                'type' => 'string',
                'max_length' => 32,
                'required' => false,
                'ru' => 'Новый логин'
            ]
        ],
        'is_staff' => false
    ],
    'login' => array(
        'ru' => 'Авторизация',
        'category' => 'dialog',
        'type' => 'none',
        'params' => array(
            'login' => array(
                'type' => 'string',
                'max_length' => 32,
                'required' => true,
            ),
            'password' => array(
                'type' => 'string',
                'max_length' => 64,
                'required' => true,
            ),
        ),
        'is_staff' => false
    ),
    'register' => array(
        'ru' => 'Регистрация',
        'category' => 'dialog',
        'type' => 'none',
        'params' => array(
            'login' => array(
                'type' => 'string',
                'max_length' => 32
            ),
            'password' => array(
                'type' => 'string',
                'max_length' => 64
            )
        ),
    ),

);
