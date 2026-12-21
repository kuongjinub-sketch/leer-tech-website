const express = require("express");
const { registerUser, loginUser, changePassword } = require("../config/authController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/change-password", requireAuth, changePassword);
router.get("/me", requireAuth, (req, res) => {
    res.json({
        user: {
            id: req.user._id,
            fullName: req.user.fullName,
            email: req.user.email,
            role: req.user.role,
            mustChangePassword: Boolean(req.user.mustChangePassword)
        }
    });
});

module.exports = router;
