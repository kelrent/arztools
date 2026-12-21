<?
    session_start();
    require_once("../../assets/assets.php");
    require_once("../../assets/functions.php");
    require_once("../../../connection.php");
    $auth = authuser();
    if (!$auth["auth"]) {
        exit;
    }
    $user = $auth["user"];
    if (!checkDostup($user, "ADD_LEADER")) {
        exit;
    } ?>
<form class="needs-validation" novalidate id="form-leader-add">
    <? if (empty($_POST["iduser"])) { ?>
    <div class="mb-2">
        <label for="NickName" class="form-label">Введите игровой ник руководителя</label>
        <input placeholder="Пример: Diego_Williams" name="NickName" type="text" class="form-control" pattern="^[A-Z][a-zA-z]+_[A-Z][a-zA-Z]+$" id="NickName" required>
        <div class="invalid-feedback">
            Ник неверного формата!
        </div>
    </div>  
    <? } else {
        $userload = userforid($_POST["iduser"]);
        if (!empty($userload)) {?>
            <div class="d-flex align-items-center mb-2 form-leader-add-info">
                <span class="me-2">Назначение: <a href="/profile.php?id=<?=$userload["id"]?>"><?=$userload["nick"]?></a> [ID: <?=$userload["id"]?>]</span>
                <? if (!empty($userload["idds"])) {?>
                    <a class="me-2" href="https://discord.com/users/<?= $userload["idds"] ?>" target="_blank"><i class="fa-brands fa-discord"></i></a>
                <? }
                if (!empty($userload["vkid"])) { ?>
                    <a href="https://vk.ru/id<?= $userload["vkid"] ?>" target="_blank"><i class="fa-brands fa-vk"></i></a>
                <? } ?>
            </div>
        <? } ?>
        <input type="hidden" value="" id="NickName">
    <? } ?>
    <div class="mb-2">
        <label for="idacc" class="form-label">ID игрового аккаунта</label>
        <input type="text" class="form-control" name="idacc" id="idacc" required placeholder="Например: 123123123" pattern="^\d+$">
        <div class="invalid-feedback">
            Не указан ID Аккаунта!
        </div>
    </div>
    <div class="mb-2">
        <label for="rank" class="form-label">Должность</label>
        <select class="form-select" name="rank" id="rank" required>
            <option selected disabled value="">Выберите...</option>
            <? foreach($doljnost as $k => $v) { ?> 
                <option value="<?=$k?>"><?=$v?></option>   
            <?}?>
        </select>
        <div class="invalid-feedback">
            Не выбрана должность!
        </div>                    
    </div>
    <div class="mb-2">
        <label for="fraction" class="form-label">Фракция</label>
        <select class="form-select" name="fraction" id="fraction" required>
            <option selected disabled value="">Выберите...</option>
            <? 
                foreach (getAllMeFractions($user) as $v) { ?>
                    <option value="<?=$v["idfrac"]?>"><?= $v["fullname"] ?></option> 
                <? }
            ?>
        </select>
        <div class="invalid-feedback">
            Не выбрана фракция!
        </div>                    
    </div>
    <div class="mb-2">
        <label for="reason" class="form-label">Причина постановления</label>
        <select class="form-select" name="reason" id="reason" required>
            <option selected disabled value="">Выберите...</option>
            <option>Собеседование</option>
            <option>Восстановление</option>
            <option>Доверенное лицо</option>
            <option>Передача</option>
            <option>Отчёт</option>
            <option>Выборы</option>
            <option>Указ</option>
            <option>ВРИО</option>
        </select>
        <div class="invalid-feedback">
            Не выбрана причина!
        </div>                    
    </div>
    <div class="mb-2">
        <label for="postdate" class="form-label">Дата постановления</label>
        <input type="date" class="form-control" name="postdate" value="<?=date("Y-m-d")?>" id="postdate" required>
        <div class="invalid-feedback">
            Не указана дата!
        </div>
    </div>
    <button class="btn main-btn w-100 mb-2" id="createLeader" type="submit">Сохранить</button>
    <button class="btn btn-danger w-100" onclick="returnToFormInfo()">Назад</button>
</form>