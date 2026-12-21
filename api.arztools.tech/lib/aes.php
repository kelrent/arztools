<?php

class AES {
    const keySize_128 = 16;
    const keySize_192 = 24;
    const keySize_256 = 32;

    const modeOfOperation_OFB = 0;
    const modeOfOperation_CFB = 1;
    const modeOfOperation_CBC = 2;

    public static function encrypt($bytesIn, $mode, $key, $size, $iv) {
        if(count($key)%$size) {
            throw new Exception('Key length does not match specified size.');
        }
        if(count($iv)%16) {
            throw new Exception('iv length must be 128 bits.');
        }
        
        $byteArray = array();
        $input = array();
        $output = array();
        $ciphertext = array();
        $cipherOut = array();
        $firstRound = true;
        
        if ($bytesIn !== null) {
            for ($j = 0;$j < ceil(count($bytesIn)/16); $j++) {
                $start = $j*16;
                $end = $j*16+16;
                if($j*16+16 > count($bytesIn))
                    $end = count($bytesIn);
                $byteArray = self::getPaddedBlock($bytesIn,$start,$end,$mode);
                if ($mode == self::modeOfOperation_CFB) {
                    if ($firstRound) {
                        $output = self::encryptBlock($iv, $key, $size);
                        $firstRound = false;
                    }
                    else
                        $output = self::encryptBlock($input, $key, $size);
                    for ($i = 0; $i < 16; $i++)
                        $ciphertext[$i] = $byteArray[$i] ^ $output[$i];
                    for($k = 0;$k < $end-$start;$k++)
                        array_push($cipherOut, $ciphertext[$k]);
                    $input = $ciphertext;
                }
                else if ($mode == self::modeOfOperation_OFB) {
                    if ($firstRound) {
                        $output = self::encryptBlock($iv, $key, $size);
                        $firstRound = false;
                    }
                    else
                        $output = self::encryptBlock($input, $key, $size);
                    for ($i = 0; $i < 16; $i++)
                        $ciphertext[$i] = $byteArray[$i] ^ $output[$i];
                    for($k = 0;$k < $end-$start;$k++)
                        array_push($cipherOut, $ciphertext[$k]);
                    $input = $output;
                }
                else if ($mode == self::modeOfOperation_CBC) {
                    for ($i = 0; $i < 16; $i++)
                        $input[$i] = $byteArray[$i] ^ (($firstRound) ? $iv[$i] : $ciphertext[$i]);
                    $firstRound = false;
                    $ciphertext = self::encryptBlock($input, $key, $size);
                    for($k = 0;$k < 16;$k++)
                        array_push($cipherOut, $ciphertext[$k]);
                }
            }
        }
        return array('mode' => $mode, 'originalsize' => count($bytesIn), 'cipher' => $cipherOut);
    }
    
    public static function decrypt($cipherIn,$originalsize,$mode,$key,$size,$iv) {
        if(count($key)%$size) {
            throw new Exception('Key length does not match specified size.');
            return null;
        }
        if(count($iv)%16) {
            throw new Exception('iv length must be 128 bits.');
        }
        
        $ciphertext = array();
        $input = array();
        $output = array();
        $byteArray = array();
        $bytesOut = array();
        $firstRound = true;
        
        if ($cipherIn !== null) {
            for ($j = 0;$j < ceil(count($cipherIn)/16); $j++) {
                $start = $j*16;
                $end = $j*16+16;
                if($j*16+16 > count($cipherIn))
                    $end = count($cipherIn);
                $ciphertext = self::getPaddedBlock($cipherIn,$start,$end,$mode);
                if ($mode == self::modeOfOperation_CFB) {
                    if ($firstRound) {
                        $output = self::encryptBlock($iv, $key, $size);
                        $firstRound = false;
                    }
                    else
                        $output = self::encryptBlock($input, $key, $size);
                    for ($i = 0; $i < 16; $i++)
                        $byteArray[$i] = $output[$i] ^ $ciphertext[$i];
                    for($k = 0;$k < $end-$start;$k++)
                        array_push($bytesOut, $byteArray[$k]);
                    $input = $ciphertext;
                }
                else if ($mode == self::modeOfOperation_OFB) {
                    if ($firstRound) {
                        $output = self::encryptBlock($iv, $key, $size);
                        $firstRound = false;
                    }
                    else
                        $output = self::encryptBlock($input, $key, $size);
                    for ($i = 0; $i < 16; $i++)
                        $byteArray[$i] = $output[$i] ^ $ciphertext[$i];
                    for($k = 0;$k < $end-$start;$k++)
                        array_push($bytesOut, $byteArray[$k]);
                    $input = $output;
                }
                else if($mode == self::modeOfOperation_CBC) {
                    $output = self::decryptBlock($ciphertext, $key, $size);
                    for ($i = 0; $i < 16; $i++)
                        $byteArray[$i] = (($firstRound) ? $iv[$i] : $input[$i]) ^ $output[$i];
                    $firstRound = false;
                    if ($originalsize < $end)
                        for($k = 0;$k < $originalsize-$start;$k++)
                            array_push($bytesOut, $byteArray[$k]);
                    else
                        for($k = 0;$k < $end-$start;$k++)
                            array_push($bytesOut, $byteArray[$k]);
                    $input = $ciphertext;
                }
            }
        }
        return $bytesOut;
    }

    private static function getPaddedBlock($bytesIn,$start,$end,$mode) {
        if($end - $start > 16)
            $end = $start + 16;
        
        $xarray = array_slice($bytesIn, $start, $end-$start);
        $cpad = 16 - count($xarray);
        
        while(count($xarray) < 16){
            array_push($xarray, $cpad);
        }
        
        return $xarray;
    }
    
    private static function encryptBlock($input,$key,$size) {
        return $input;
    }
    
    private static function decryptBlock($input, $key, $size) {
        return $input;
    }
}