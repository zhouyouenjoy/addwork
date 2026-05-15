// Auto.js 自动化脚本 - 添加工作记录
"auto";

// 确保控制台可见
console.show();

// 日志函数
function log(msg) {
    console.log(msg);
    toast(msg);
    // 同时输出到控制台和悬浮窗
    console.verbose(msg);
}

// 在指定滚轮区域中查找当前显示的值（通过desc属性）
function getCurrentValueByDesc(bounds) {
    /**
     * bounds: {left, top, right, bottom}
     * 返回: 当前显示的文本值（从desc属性获取）
     */
    try {
        // 方法1：查找 className = android.view.View 且 depth = 11 的元素
        var viewElements = className("android.view.View")
            .depth(11)
            .boundsInside(bounds.left, bounds.top, bounds.right, bounds.bottom)
            .find();
        
        if (viewElements && viewElements.length > 0) {
            // 获取第一个元素的desc属性
            var desc = viewElements[0].desc() || "";
            if (desc) {
                log("通过View.desc获取到值: [" + desc + "]");
                return desc;
            }
        }
        
        // 方法2：在该坐标范围内查找所有 Picker 元素
        var elements = classNameContains("Picker")
            .boundsInside(bounds.left, bounds.top, bounds.right, bounds.bottom)
            .find();
        
        if (elements && elements.length > 0) {
            // 获取第一个元素的desc属性
            var desc = elements[0].desc() || "";
            if (desc) {
                log("通过Picker.desc获取到值: [" + desc + "]");
                return desc;
            }
        }
        
        // 方法3：如果没找到，尝试查找TextView
        var texts = className("TextView")
            .boundsInside(bounds.left, bounds.top, bounds.right, bounds.bottom)
            .find();
        
        // 找到中间位置的文本
        var centerY = (bounds.top + bounds.bottom) / 2;
        var closestText = "";
        var minDistance = 99999;
        
        for (var i = 0; i < texts.length; i++) {
            var textBounds = texts[i].bounds();
            var textCenterY = (textBounds.top + textBounds.bottom) / 2;
            var distance = Math.abs(textCenterY - centerY);
            
            if (distance < minDistance) {
                minDistance = distance;
                closestText = texts[i].text() || "";
            }
        }
        
        if (closestText) {
            log("通过text获取到值: [" + closestText + "]");
        }
        
        return closestText;
    } catch (e) {
        log("获取当前值失败: " + e.message);
        return "";
    }
}

// 滚动日期滚轮到目标值（月和日在同一滚轮）
function scrollToDateTarget(bounds, targetMonth, targetDay, maxAttempts) {
    /**
     * bounds: 滚轮区域的坐标范围
     * targetMonth: 目标月份（如 4）
     * targetDay: 目标日期（如 1）
     * maxAttempts: 最大尝试次数
     */
    var centerX = (bounds.left + bounds.right) / 2;
    var centerY = (bounds.top + bounds.bottom) / 2;
    
    for (var i = 0; i < maxAttempts; i++) {
        // 获取当前显示的完整值（从desc属性或text属性）
        var currentValue = getCurrentValueByDesc(bounds);
        log("第" + (i + 1) + "次 - 当前值: [" + currentValue + "]");
        
        // 提取当前的月和日
        var currentMonthMatch = currentValue.match(/(\d+)月/);
        var currentDayMatch = currentValue.match(/(\d+)日/);
        
        var currentMonth = currentMonthMatch ? parseInt(currentMonthMatch[1]) : 0;
        var currentDay = currentDayMatch ? parseInt(currentDayMatch[1]) : 0;
        
        log("当前: " + currentMonth + "月" + currentDay + "日, 目标: " + targetMonth + "月" + targetDay + "日");
        
        // 检查是否已到达目标值
        if (currentMonth === targetMonth && currentDay === targetDay) {
            log("✓ 已到达目标值: " + targetMonth + "月" + targetDay + "日");
            return true;
        }
        
        // 判断滚动方向（月份区域：向上滚动减小，向下滚动增大）
        var needScrollUp = false;
        
        // 先比较月份
        if (targetMonth > currentMonth) {
            needScrollUp = false; // 需要增大，向下滚动
            log("→ 月份需要增大，向下滚动");
        } else if (targetMonth < currentMonth) {
            needScrollUp = true; // 需要减小，向上滚动
            log("→ 月份需要减小，向上滚动");
        } else {
            // 月份相同，比较日期
            if (targetDay > currentDay) {
                needScrollUp = false; // 需要增大，向下滚动
                log("→ 月份相同，日期需要增大，向下滚动");
            } else if (targetDay < currentDay) {
                needScrollUp = true; // 需要减小，向上滚动
                log("→ 月份相同，日期需要减小，向上滚动");
            }
        }
        
        // 执行滚动
        if (needScrollUp) {
            // 向上滑动（手指从下往上）- 使滚轮向上滚动
            swipe(centerX, centerY -150, centerX, centerY , 300);
            log("→ 向上滑动");
        } else {
            // 向下滑动（手指从上往下）- 使滚轮向下滚动
            swipe(centerX, centerY +150, centerX, centerY , 300);
            log("→ 向下滑动");
        }
        
        sleep(600); // 等待滚轮稳定
    }
    
    log("✗ 未在 " + maxAttempts + " 次内到达目标值");
    return false;
}

// 滚动滚轮到目标值（时和分）
function scrollToTarget(bounds, targetValue, maxAttempts, scrollDirection) {
    /**
     * bounds: 滚轮区域的坐标范围
     * targetValue: 目标值（如 "09", "00"）
     * maxAttempts: 最大尝试次数
     * scrollDirection: "up_increase" (向上滚动增大) 或 "up_decrease" (向上滚动减小)
     */
    var centerX = (bounds.left + bounds.right) / 2;
    var centerY = (bounds.top + bounds.bottom) / 2;
    
    for (var i = 0; i < maxAttempts; i++) {
        // 获取当前显示的值（从desc属性）
        var currentValue = getCurrentValueByDesc(bounds);
        
        log("第" + (i + 1) + "次 - 当前: [" + currentValue + "], 目标: [" + targetValue + "]");
        
        // 直接比较字符串
        if (currentValue === targetValue) {
            log("✓ 已到达目标值: " + targetValue);
            return true;
        }
        
        // 提取数字并比较 - 注意：必须指定基数10，避免前导零被误认为八进制
        var currentNum = parseInt(currentValue, 10);
        var targetNum = parseInt(targetValue, 10);
        
        log("当前=" + currentNum + ", 目标=" + targetNum);
        
        if (isNaN(currentNum) || isNaN(targetNum)) {
            log("⚠ 无法解析数字，跳过本次");
            sleep(600);
            continue;
        }
        
        var needScrollUp = false;
        
        if (scrollDirection === "up_increase") {
            // 向上滚动增大：目标值 > 当前值时向上滑动
            needScrollUp = (targetNum > currentNum);
        } else if (scrollDirection === "up_decrease") {
            // 向上滚动减小：目标值 < 当前值时向上滑动
            needScrollUp = (targetNum < currentNum);
        }
        
        if (needScrollUp) {
            // 向上滑动（手指从下往上）- 使滚轮向上滚动
            swipe(centerX, centerY - 150, centerX, centerY + 150, 300);
            log("→ 向上滑动");
        } else {
            // 向下滑动（手指从上往下）- 使滚轮向下滚动
            swipe(centerX, centerY + 150, centerX, centerY - 150, 300);
            log("→ 向下滑动");
        }
        
        sleep(600);
    }
    
    log("✗ 未在 " + maxAttempts + " 次内到达目标值: " + targetValue);
    return false;
}

// 显示启动提示
toast("脚本开始执行...");
sleep(1000);

try {
 
    log("脚本开始执行...");
    
    // ⭐ 第一部分：填写输入框
    
    // 查找所有可编辑的输入框
    var editableFields = className("EditText").find();
    
    if (editableFields && editableFields.length >= 3) {
        log("找到 " + editableFields.length + " 个输入框");
        
        // 填写第二个输入框（门前三包）
        var secondField = editableFields[1];
        log("准备填写第二个输入框...");
        
        // 点击激活输入框
        secondField.click();
        sleep(800);
        
        // 使用setText输入
        var secondContent = "门前三包";
        try {
            secondField.setText(secondContent);
            sleep(1000);
            var actualText = secondField.text() || "";
            log("第二个输入框内容: [" + actualText + "]");
            if (actualText.indexOf(secondContent) !== -1) {
                log("✓ 第二个输入框填写成功");
            }
        } catch (e) {
            log("第二个输入框填写失败: " + e.message);
        }
        
        // 点击屏幕空白区域收起键盘
        click(10, device.height / 2);
        sleep(500);
        
        // 填写第三个输入框（龙津街道）- 使用精确坐标定位
        log("准备填写第三个输入框...");
        
        var thirdContent = "龙津街道";
        var inputSuccess = false;
        
        for (var attempt = 0; attempt < 5; attempt++) {
            log("第" + (attempt + 1) + "次尝试（坐标定位 + paste）");
            
            // 1. 计算输入框中心坐标并点击
            // bounds = (285,1272,1038,1347)
            var centerX = (285 + 1038) / 2;  // 661.5
            var centerY = (1272 + 1347) / 2; // 1309.5
            
            log("点击坐标: (" + centerX + ", " + centerY + ")");
            click(centerX, centerY);
            sleep(800);
            
            // 2. 查找输入框并清空内容
            try {
                var targetField = className("EditText")
                    .boundsInside(285, 1272, 1038, 1347)
                    .findOne(2000);
                
                if (targetField) {
                    // 先读取当前内容
                    var currentText = targetField.text() || "";
                    log("清空前内容: [" + currentText + "]");
                    
                    // 清空输入框
                    targetField.setText("");
                    sleep(500);
                    
                    // 验证是否清空成功
                    var clearedText = targetField.text() || "";
                    log("清空后内容: [" + clearedText + "]");
                }
            } catch (e) {
                log("清空操作异常: " + e.message);
            }
            
            // 3. 设置剪贴板内容
            setClip(thirdContent);
            sleep(300);
            
            // 4. 调用 paste() 方法粘贴
            try {
                // 再次查找该坐标附近的输入框元素
                var targetField = className("EditText")
                    .boundsInside(285, 1272, 1038, 1347)
                    .findOne(2000);
                
                if (targetField) {
                    targetField.paste();
                    sleep(1000);
                    log("已使用 paste() 方法粘贴");
                } else {
                    log("未找到输入框元素，尝试 InputText");
                    InputText(thirdContent);
                    sleep(1000);
                }
            } catch (e) {
                log("paste() 失败: " + e.message);
                
                // 备选：InputText
                try {
                    InputText(thirdContent);
                    sleep(1000);
                    log("已使用 InputText");
                } catch (e2) {
                    log("InputText 也失败: " + e2.message);
                }
            }
            
            // 5. 验证是否成功
            try {
                var verifyField = className("EditText")
                    .boundsInside(285, 1272, 1038, 1347)
                    .findOne(2000);
                
                if (verifyField) {
                    var actualText = verifyField.text() || "";
                    log("当前内容：[" + actualText + "]");
                    
                    if (actualText.indexOf(thirdContent) !== -1) {
                        log("✓ 输入成功！");
                        inputSuccess = true;
                        break;
                    }
                }
            } catch (e) {
                log("验证失败: " + e.message);
            }
            
            log("未成功，继续尝试...");
        }
        
        if (!inputSuccess) {
            log("✗✗✗ 所有尝试都未能成功写入第三个输入框");
            toast("第三个输入框写入失败，请检查日志");
        }
        
        // 点击屏幕空白区域收起键盘
        click(10, device.height / 2);
        sleep(500);
        
        log("已完成所有输入框填写！");
    } else {
        log("未找到足够的输入框（找到 " + (editableFields ? editableFields.length : 0) + " 个）");
        toast("未找到输入框");
    }
    
    sleep(1000);
    
    // ⭐ 第二部分：设置开始时间
    
    log("⭐ 查找'开始时间'元素...");
    var startTimeLabel = textContains("开始时间").findOne(5000);
    
    if (startTimeLabel) {
        log("找到'开始时间'标签");
        
        // 获取标签的父元素并点击（点击最上层容器）
        var parentElement = startTimeLabel.parent();
        while (parentElement && parentElement.className() !== "android.view.ViewGroup") {
            parentElement = parentElement.parent();
        }
        
        if (parentElement) {
            log("点击开始时间的父容器");
            parentElement.click();
            sleep(2000); // 等待时间选择器弹出
        } else {
            log("直接点击开始时间标签");
            startTimeLabel.click();
            sleep(2000);
        }
        
        // ⭐ 第二步：定义三个滚轮区域的坐标
        log("⭐ 定义滚轮区域坐标...");
        
        var dateBounds = {left: 72, top: 1296, right: 384, bottom: 2016};      // 日（格式：x月x日周x，向上滚动减小）
        var hourBounds = {left: 384, top: 1296, right: 696, bottom: 2016};    // 时（0-23，向上滚动减小）
        var minuteBounds = {left: 696, top: 1296, right: 1008, bottom: 2016}; // 分（0-59，向上滚动减小）
        
        log("日区域: (" + dateBounds.left + "," + dateBounds.top + "," + dateBounds.right + "," + dateBounds.bottom + ")");
        log("时区域: (" + hourBounds.left + "," + hourBounds.top + "," + hourBounds.right + "," + hourBounds.bottom + ")");
        log("分区域: (" + minuteBounds.left + "," + minuteBounds.top + "," + minuteBounds.right + "," + minuteBounds.bottom + ")");
        
        sleep(1000);
        
        // ⭐ 第三步：滚动到 4月1日（日和月在同一个滚轮，智能判断方向）
        log("⭐ 滚动到 4月1日...");
        scrollToDateTarget(dateBounds, 4, 1, 20);
        sleep(500);
        
        // ⭐ 第四步：滚动到 09时（时区域，向上滚动减小）
        log("⭐ 滚动到 09时...");
        scrollToTarget(hourBounds, "01", 15, "up_decrease");
        sleep(500);
        
        // ⭐ 第五步：滚动到 00分（分区域，向上滚动减小）
        log("⭐ 滚动到 00分...");
        scrollToTarget(minuteBounds, "10", 15, "up_decrease");
        sleep(500);
        
        // ⭐ 第六步：点击确定按钮
        log("⭐ 点击确定按钮...");
        var confirmButton = text("确定").findOne(3000) || textContains("确定").findOne(3000);
        if (confirmButton) {
            confirmButton.click();
            sleep(1000);
            log("✓ 时间设置完成：4月1日 9时0分");
        } else {
            log("✗ 未找到确定按钮");
        }
    } else {
        log("✗ 未找到'开始时间'元素");
        toast("未找到开始时间");
    }
    
    log("脚本执行完毕");
    
} catch (e) {
    log("发生错误: " + e.message);
    console.error(e.stack);
}

log("脚本执行完毕");