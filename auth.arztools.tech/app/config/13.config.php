<?php

$_CONFIG['13']['database'] = array(
    'host' => '194.33.35.72',
    'base' => 'report_prod',
    'user' => DB_USER,
    'password' => DB_PASS
);

$_CONFIG['13']['config'] = array(
    'app' => '13',
    'app_name' => 'BlackList',
    'server_settings' => false
);


$_CONFIG['13']['menu'] = array(
    'profile' => array(
        'ru' => 'Профиль',
        'icon' => 'fa fa-user',
        'link' => '/profile'
    ),
    'blacklist' => [ 
        'ru' => 'Чёрный список',
        'access' => 1,
        'icon' => 'fab fa-dev',
        'items' => array(
            'add' => array(
                'ru' => 'Добавить',
                'access' => 3,
                'link' => '/add_blacklist'
            ),
            'bl_project' => array(
                'ru' => 'ЧС Проекта',
                'access' => 1,
                'link' => '/blacklist?project'
            ),
            'bl_server' => [
                'ru' => 'ЧС Сервера',
                'access' => 1,
                'link' => '/blacklist?server'
            ],
            'bl_admins' => [
                'ru' => 'ЧС Администрации',
                'access' => 1,
                'link' => '/blacklist?admin'
            ]
        )
    ],
);

$_CONFIG['13']['accesses'] = [
    0 => "Без доступа",
    1 => "Тех. Администратор",
    2 => "Куратор",
    3 => "Заместитель ГА",
    4 => "Гл. Администратор",
    5 => "Спец. Администратор",
    6 => "Разработчик"
];

$_CONFIG['13']['api']['methods'] = array(
    'blacklist' => [ 
        'ru' => 'Получение списка ЧС',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [ 
            'type' => [ 
                'type' => 'string',
                'required' => true,
                'max_length' => 32,
                'ru' => 'Тип ЧС'
            ]
        ],
    ],
    'logs' => [ 
        'ru' => 'Список действий',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [ 
        ],
    ],
    'blacklist_log' => [ 
        'ru' => 'Получение лога ЧС',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [ 
            'id' => [ 
                'type' => 'string',
                'required' => true,
                'max_length' => 32,
                'ru' => 'Идентификатор действия'
            ]
        ],
    ],
    'blacklist_amnesty' => [ 
        'ru' => 'Амнистирование ЧС',
        'category' => 'dialog',
        'type' => 'none',
        'params' => [ 
            'id' => [ 
                'type' => 'string',
                'required' => true,
                'max_length' => 32,
                'ru' => 'Идентификатор ЧС'
            ]
        ],
    ],
    'add_blacklist' => [
        'ru' => 'Добавление в ЧС',
        'category' => 'dialog',
        'type' => 'none',
        'access' => 1,
        'params' => [
            'nickname' => [
                'type' => 'string',
                'required' => true,
                'max_length' => 32,
                'min_length' => 3,
                'ru' => 'Никнейм'
            ],
            'server' => [
                'type' => 'int',
                'required' => true,
                'min_length' => 1,
                'max_length' => 5,
                'ru' => 'Сервер'
            ],
            'id' => [
                'type' => 'int',
                'required' => true,
                'min_length' => 1,
                'max_length' => 10,
                'ru' => 'ID Аккаунта'
            ],
            'ip' => [
                'type' => 'string',
                'required' => true,
                'min_length' => 1,
                'max_length' => 128,
                'ru' => 'IP Адрес'
            ],
            'vk' => [
                'type' => 'int',
                'required' => false,
                'min_length' => 1,
                'max_length' => 30,
                'ru' => 'Ссылка на VK'
            ],
            'discord' => [
                'type' => 'int',
                'required' => false,
                'min_length' => 1,
                'max_length' => 30,
                'ru' => 'Discord ID'
            ],
            'telegram' => [
                'type' => 'int',
                'required' => false,
                'min_length' => 1,
                'max_length' => 30,
                'ru' => 'Telegram ID'
            ],
            'reason' => [
                'type' => 'string',
                'required' => true,
                'min_length' => 1,
                'max_length' => 128,
                'ru' => 'Причина'
            ],
            'type' => [
                'type' => 'string',
                'required' => true,
                'max_length' => 32,
                'min_length' => 3,
                'ru' => 'Тип ЧС'
            ],
            'description' => [
                'type' => 'string',
                'required' => true,
                'min_length' => 1,
                'max_length' => 4096,
                'ru' => 'Доказательства'
            ],

        ]
    ],
        'blacklist_update' => [
        'ru' => 'Обновление ЧСа',
        'category' => 'dialog',
        'access' => 1,
        'type' => 'none',
        'params' => [
            'nickname' => [
                'type' => 'string',
                'required' => true,
                'max_length' => 32,
                'min_length' => 3,
                'ru' => 'Никнейм'
            ],
            'server' => [
                'type' => 'int',
                'required' => true,
                'min_length' => 1,
                'max_length' => 5,
                'ru' => 'Сервер'
            ],
            'id' => [
                'type' => 'int',
                'required' => true,
                'min_length' => 1,
                'max_length' => 10,
                'ru' => 'ID ЧС'
            ],
            'id_acc' => [
                'type' => 'int',
                'required' => true,
                'min_length' => 1,
                'max_length' => 10,
                'ru' => 'ID Аккаунта'
            ],
            'ip' => [
                'type' => 'string',
                'required' => true,
                'min_length' => 1,
                'max_length' => 128,
                'ru' => 'IP Адрес'
            ],
            'vk' => [
                'type' => 'int',
                'required' => false,
                'min_length' => 1,
                'max_length' => 30,
                'ru' => 'Ссылка на VK'
            ],
            'discord' => [
                'type' => 'int',
                'required' => false,
                'min_length' => 1,
                'max_length' => 30,
                'ru' => 'Discord ID'
            ],
            'telegram' => [
                'type' => 'int',
                'required' => false,
                'min_length' => 1,
                'max_length' => 30,
                'ru' => 'Telegram ID'
            ],
            'reason' => [
                'type' => 'string',
                'required' => true,
                'min_length' => 1,
                'max_length' => 128,
                'ru' => 'Причина'
            ],
            'type' => [
                'type' => 'string',
                'required' => true,
                'max_length' => 32,
                'min_length' => 3,
                'ru' => 'Тип ЧС'
            ],
            'description' => [
                'type' => 'string',
                'required' => true,
                'min_length' => 1,
                'max_length' => 4096,
                'ru' => 'Доказательства'
            ],

        ]
    ]
);