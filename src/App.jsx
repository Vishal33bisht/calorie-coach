import React, { useState, useEffect } from 'react';
import './App.css';
import { createUser, getUsers, addFoodLog, getFoodLogs } from "./api";

// Food database with portion-based measurements + grams
const foodDatabase = {
  Rice: {
    portions: {
      'Small Bowl': { grams: 100, calories: 100, protein: 2, carbs: 22, fat: 0.5 },
      'Medium Bowl': { grams: 180, calories: 150, protein: 3, carbs: 33, fat: 0.8 },
      'Large Bowl': { grams: 250, calories: 200, protein: 4, carbs: 44, fat: 1 }
    }
  },
  'Chicken Curry': {
    portions: {
      'Small Bowl': { grams: 150, calories: 180, protein: 15, carbs: 8, fat: 10 },
      'Medium Bowl': { grams: 250, calories: 270, protein: 22, carbs: 12, fat: 15 },
      'Large Bowl': { grams: 350, calories: 360, protein: 30, carbs: 16, fat: 20 }
    }
  },
  Dal: {
    portions: {
      'Small Bowl': { grams: 150, calories: 100, protein: 6, carbs: 15, fat: 2 },
      'Medium Bowl': { grams: 220, calories: 150, protein: 9, carbs: 22, fat: 3 },
      'Large Bowl': { grams: 300, calories: 200, protein: 12, carbs: 30, fat: 4 }
    }
  },
  'Chapati/Roti': {
    portions: {
      '1 Piece': { grams: 40, calories: 70, protein: 3, carbs: 15, fat: 0.5 }
    }
  },
  'Paneer Curry': {
    portions: {
      'Small Bowl': { grams: 150, calories: 200, protein: 12, carbs: 10, fat: 14 },
      'Medium Bowl': { grams: 230, calories: 300, protein: 18, carbs: 15, fat: 21 },
      'Large Bowl': { grams: 320, calories: 400, protein: 24, carbs: 20, fat: 28 }
    }
  },
  Egg: {
    portions: {
      '1 Egg': { grams: 50, calories: 70, protein: 6, carbs: 1, fat: 5 }
    }
  },
  Banana: {
    portions: {
      '1 Small': { grams: 90, calories: 90, protein: 1, carbs: 23, fat: 0.3 },
      '1 Medium': { grams: 118, calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
      '1 Large': { grams: 135, calories: 120, protein: 1.5, carbs: 31, fat: 0.5 }
    }
  },
  Milk: {
    portions: {
      '1 Small Glass': { grams: 200, calories: 100, protein: 5, carbs: 8, fat: 5 },
      '1 Glass': { grams: 250, calories: 150, protein: 8, carbs: 12, fat: 8 }
    }
  }
};

// Meal recommendations based on calorie and protein needs
const mealRecommendations = {
  vegetarian: {
    highCalorie: [
      { name: 'Paneer Curry with 2 Rotis', calories: 440, protein: 24 },
      { name: 'Dal with Rice and Ghee', calories: 400, protein: 15 },
      { name: 'Protein Smoothie (Milk + Banana + Protein Powder)', calories: 350, protein: 30 }
    ],
    mediumCalorie: [
      { name: 'Mixed Vegetable Curry with 1 Roti', calories: 250, protein: 10 },
      { name: 'Curd Rice with Pickle', calories: 280, protein: 12 },
      { name: 'Upma with Vegetables', calories: 300, protein: 8 }
    ]
  },
  nonVegetarian: {
    highCalorie: [
      { name: 'Chicken Curry with Rice', calories: 520, protein: 35 },
      { name: 'Egg Curry with 2 Rotis', calories: 380, protein: 20 },
      { name: 'Fish Fry with Rice', calories: 450, protein: 30 }
    ],
    mediumCalorie: [
      { name: 'Chicken Salad', calories: 250, protein: 25 },
      { name: 'Egg Bhurji with 1 Roti', calories: 280, protein: 18 },
      { name: 'Grilled Chicken with Vegetables', calories: 300, protein: 28 }
    ]
  }
};

const App = () => {
  // User profile state
  const [userProfile, setUserProfile] = useState({
    age: '',
    height: '',
    weight: '',
    gender: 'male',
    activityLevel: 'sedentary',
    dietPreference: 'vegetarian',
    goal: 'maintain'
  });

  // Calculated values
  const [bmr, setBmr] = useState(0);
  const [tdee, setTdee] = useState(0);
  const [dailyTargets, setDailyTargets] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });

  // Food tracking
  const [consumedToday, setConsumedToday] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });
  const [foodLog, setFoodLog] = useState([]);

  // Add-food UI state
  const [selectedFood, setSelectedFood] = useState('');
  const [selectedPortion, setSelectedPortion] = useState('');
  const [portionQty, setPortionQty] = useState(1); // 1–10
  const [useGrams, setUseGrams] = useState(false);
  const [gramsValue, setGramsValue] = useState('');

  // UI state
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [showRecommendations, setShowRecommendations] = useState(false);

  // Reset portion/qty/grams when food changes
  useEffect(() => {
    setSelectedPortion('');
    setPortionQty(1);
    setUseGrams(false);
    setGramsValue('');
  }, [selectedFood]);

  // Calculate BMR using Mifflin-St Jeor equation
  const calculateBMR = () => {
    const { weight, height, age, gender } = userProfile;
    if (!weight || !height || !age) return 0;

    const w = parseFloat(weight);
    const h = parseFloat(height);
    const a = parseFloat(age);

    if (gender === 'male') {
      return 10 * w + 6.25 * h - 5 * a + 5;
    } else {
      return 10 * w + 6.25 * h - 5 * a - 161;
    }
  };

  // Calculate TDEE based on activity level
  const calculateTDEE = (bmrVal) => {
    const activityMultipliers = {
      sedentary: 1.2,
      lightlyActive: 1.375,
      moderatelyActive: 1.55,
      veryActive: 1.725,
      extraActive: 1.9
    };
    return bmrVal * activityMultipliers[userProfile.activityLevel];
  };

  // Calculate daily targets based on goal
  const calculateDailyTargets = (tdeeVal) => {
    let targetCalories = tdeeVal;
    if (userProfile.goal === 'lose') targetCalories = tdeeVal - 300;
    if (userProfile.goal === 'gain') targetCalories = tdeeVal + 400;

    const protein = (targetCalories * 0.25) / 4;
    const carbs = (targetCalories * 0.45) / 4;
    const fat = (targetCalories * 0.30) / 9;

    return {
      calories: Math.round(targetCalories),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat)
    };
  };

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    const calculatedBMR = calculateBMR();
    const calculatedTDEE = calculateTDEE(calculatedBMR);
    const targets = calculateDailyTargets(calculatedTDEE);

    setBmr(Math.round(calculatedBMR));
    setTdee(Math.round(calculatedTDEE));
    setDailyTargets(targets);
    setIsOnboarded(true);
  };

  // Helpers for gram-based calculation derived from a known portion
  const getPerGram = (foodName) => {
    const foodItem = foodDatabase[foodName];
    if (!foodItem) return null;
    const portionKey = Object.keys(foodItem.portions).find(
      (k) => foodItem.portions[k].grams
    );
    if (!portionKey) return null;
    const p = foodItem.portions[portionKey];
    return {
      calories: p.calories / p.grams,
      protein: p.protein / p.grams,
      carbs: p.carbs / p.grams,
      fat: p.fat / p.grams
    };
  };

  const addFood = () => {
    if (!selectedFood) return;

    // Gram-based path
    if (useGrams) {
      const grams = parseFloat(gramsValue);
      if (!grams || grams <= 0) return;

      const perGram = getPerGram(selectedFood);
      if (!perGram) {
        alert('Gram-based estimate not available for this item.');
        return;
      }

      const cals = Math.round(perGram.calories * grams);
      const prot = + (perGram.protein * grams).toFixed(1);
      const crb = + (perGram.carbs * grams).toFixed(1);
      const ft = + (perGram.fat * grams).toFixed(1);

      const newEntry = {
        id: Date.now(),
        name: selectedFood,
        portion: `${grams} g`,
        calories: cals,
        protein: prot,
        carbs: crb,
        fat: ft
      };

      setFoodLog((prev) => [...prev, newEntry]);
      setConsumedToday((prev) => ({
        calories: prev.calories + cals,
        protein: +(prev.protein + prot).toFixed(1),
        carbs: +(prev.carbs + crb).toFixed(1),
        fat: +(prev.fat + ft).toFixed(1)
      }));

      setSelectedFood('');
      setSelectedPortion('');
      setGramsValue('');
      setUseGrams(false);
      setPortionQty(1);
      return;
    }

    // Portion-based path (with Qty up to 10)
    if (!selectedPortion) return;
    const foodItem = foodDatabase[selectedFood];
    const portion = foodItem.portions[selectedPortion];
    const qty = Math.min(Math.max(parseInt(portionQty || 1, 10), 1), 10);

    const cals = portion.calories * qty;
    const prot = +(portion.protein * qty).toFixed(1);
    const crb = +(portion.carbs * qty).toFixed(1);
    const ft = +(portion.fat * qty).toFixed(1);

    const newEntry = {
      id: Date.now(),
      name: selectedFood,
      portion: qty > 1 ? `${qty} × ${selectedPortion}` : selectedPortion,
      calories: cals,
      protein: prot,
      carbs: crb,
      fat: ft
    };

    setFoodLog((prev) => [...prev, newEntry]);
    setConsumedToday((prev) => ({
      calories: prev.calories + cals,
      protein: +(prev.protein + prot).toFixed(1),
      carbs: +(prev.carbs + crb).toFixed(1),
      fat: +(prev.fat + ft).toFixed(1)
    }));

    setSelectedFood('');
    setSelectedPortion('');
    setPortionQty(1);
  };

  const removeFood = (id) => {
    const item = foodLog.find((f) => f.id === id);
    if (!item) return;

    setFoodLog(foodLog.filter((f) => f.id !== id));
    setConsumedToday({
      calories: consumedToday.calories - item.calories,
      protein: +(consumedToday.protein - item.protein).toFixed(1),
      carbs: +(consumedToday.carbs - item.carbs).toFixed(1),
      fat: +(consumedToday.fat - item.fat).toFixed(1)
    });
  };

  const getRecommendations = () => {
    const remainingCalories = dailyTargets.calories - consumedToday.calories;

    const recommendations =
      userProfile.dietPreference === 'vegetarian'
        ? mealRecommendations.vegetarian
        : mealRecommendations.nonVegetarian;

    const suitable = remainingCalories > 400 ? recommendations.highCalorie : recommendations.mediumCalorie;
    return suitable.filter((meal) => meal.calories <= remainingCalories + 100);
  };

  const getProgress = (consumed, target) => {
    if (!target || target <= 0) return 0;
    return Math.min((consumed / target) * 100, 100);
  };

  if (!isOnboarded) {
    return (
      <div className="app">
        <div className="onboarding">
          <h1>Welcome to CalTrack</h1>
          <p>Let's set up your profile to calculate your daily calorie needs</p>

          <form onSubmit={handleProfileSubmit}>
            <div className="form-group">
              <label>Age</label>
              <input
                type="number"
                min="10"
                max="100"
                value={userProfile.age}
                onChange={(e) => setUserProfile({ ...userProfile, age: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Height (cm)</label>
              <input
                type="number"
                min="100"
                max="250"
                value={userProfile.height}
                onChange={(e) => setUserProfile({ ...userProfile, height: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Weight (kg)</label>
              <input
                type="number"
                min="30"
                max="250"
                value={userProfile.weight}
                onChange={(e) => setUserProfile({ ...userProfile, weight: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Gender</label>
              <select
                value={userProfile.gender}
                onChange={(e) => setUserProfile({ ...userProfile, gender: e.target.value })}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            <div className="form-group">
              <label>Activity Level</label>
              <select
                value={userProfile.activityLevel}
                onChange={(e) => setUserProfile({ ...userProfile, activityLevel: e.target.value })}
              >
                <option value="sedentary">Sedentary (little or no exercise)</option>
                <option value="lightlyActive">Lightly Active (1-3 days/week)</option>
                <option value="moderatelyActive">Moderately Active (3-5 days/week)</option>
                <option value="veryActive">Very Active (6-7 days/week)</option>
                <option value="extraActive">Extra Active (very hard exercise)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Diet Preference</label>
              <select
                value={userProfile.dietPreference}
                onChange={(e) => setUserProfile({ ...userProfile, dietPreference: e.target.value })}
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="nonVegetarian">Non-Vegetarian</option>
              </select>
            </div>

            <div className="form-group">
              <label>Goal</label>
              <select
                value={userProfile.goal}
                onChange={(e) => setUserProfile({ ...userProfile, goal: e.target.value })}
              >
                <option value="lose">Lose Weight (-300 calories)</option>
                <option value="maintain">Maintain Weight</option>
                <option value="gain">Gain Weight (+400 calories)</option>
              </select>
            </div>

            <button type="submit" className="submit-btn">Calculate My Targets</button>
          </form>
        </div>
      </div>
    );
  }

  const remainingCalories = dailyTargets.calories - consumedToday.calories;
  const remainingProtein = dailyTargets.protein - consumedToday.protein;
  const goalWord =
    userProfile.goal === 'gain' ? 'surplus' : userProfile.goal === 'lose' ? 'deficit' : 'goal';
  const statusMsg =
    remainingCalories >= 0
      ? `You have ${Math.round(remainingCalories)} calories left to eat to reach your ${goalWord}.`
      : `You've exceeded your ${goalWord} by ${Math.abs(Math.round(remainingCalories))} calories.`;

  const selectedPortionGrams =
    selectedFood && selectedPortion
      ? foodDatabase[selectedFood]?.portions[selectedPortion]?.grams
      : null;

  return (
    <div className="app">
      <header>
        <h1>CalTrack</h1>
        <div className="header-info">
          <span>BMR: {bmr} cal</span>
          <span>TDEE: {tdee} cal</span>
          <span>Target: {dailyTargets.calories} cal</span>
        </div>
      </header>

      <div className="dashboard">
        <h2>Today's Progress</h2>

        <div className="progress-cards">
          <div className="progress-card">
            <h3>Calories</h3>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${getProgress(consumedToday.calories, dailyTargets.calories)}%` }}
              ></div>
            </div>
            <p>{consumedToday.calories} / {dailyTargets.calories} kcal</p>
            <p className="remaining">
              {remainingCalories >= 0
                ? `${Math.round(remainingCalories)} kcal remaining`
                : `Over by ${Math.abs(Math.round(remainingCalories))} kcal`}
            </p>
          </div>

          <div className="progress-card">
            <h3>Protein</h3>
            <div className="progress-bar">
              <div
                className="progress-fill protein"
                style={{ width: `${getProgress(consumedToday.protein, dailyTargets.protein)}%` }}
              ></div>
            </div>
            <p>{consumedToday.protein}g / {dailyTargets.protein}g</p>
          </div>

          <div className="progress-card">
            <h3>Carbs</h3>
            <div className="progress-bar">
              <div
                className="progress-fill carbs"
                style={{ width: `${getProgress(consumedToday.carbs, dailyTargets.carbs)}%` }}
              ></div>
            </div>
            <p>{consumedToday.carbs}g / {dailyTargets.carbs}g</p>
          </div>

          <div className="progress-card">
            <h3>Fat</h3>
            <div className="progress-bar">
              <div
                className="progress-fill fat"
                style={{ width: `${getProgress(consumedToday.fat, dailyTargets.fat)}%` }}
              ></div>
            </div>
            <p>{consumedToday.fat}g / {dailyTargets.fat}g</p>
          </div>
        </div>

        <p className="status-msg">{statusMsg}</p>

        <section className="food-adder">
          <h2>Add Food</h2>
          <div className="controls">
            <input
              list="food-list"
              placeholder="Search food (e.g., Rice, Dal, Paneer Curry)"
              value={selectedFood}
              onChange={(e) => setSelectedFood(e.target.value)}
            />
            <datalist id="food-list">
              {Object.keys(foodDatabase).map((food) => (
                <option key={food} value={food} />
              ))}
            </datalist>

            <select
              value={selectedPortion}
              onChange={(e) => setSelectedPortion(e.target.value)}
              disabled={!foodDatabase[selectedFood] || useGrams}
            >
              <option value="">Select portion</option>
              {selectedFood &&
                foodDatabase[selectedFood] &&
                Object.keys(foodDatabase[selectedFood].portions).map((p) => {
                  const grams = foodDatabase[selectedFood].portions[p].grams;
                  return (
                    <option key={p} value={p}>
                      {p}{grams ? ` (~${grams} g)` : ''}
                    </option>
                  );
                })}
            </select>

            {useGrams ? (
              <input
                type="number"
                min="10"
                step="5"
                placeholder="Grams"
                value={gramsValue}
                onChange={(e) => setGramsValue(e.target.value)}
              />
            ) : (
              <input
                type="number"
                min="1"
                max="10"
                value={portionQty}
                onChange={(e) => setPortionQty(e.target.value)}
                title="Quantity (1–10). For chapati, you can add up to 10."
              />
            )}

            <button
              onClick={addFood}
              disabled={
                !selectedFood ||
                (!useGrams && !selectedPortion) ||
                (useGrams && (!gramsValue || gramsValue <= 0))
              }
            >
              Add
            </button>
          </div>

          <label className="inline-toggle">
            <input
              type="checkbox"
              checked={useGrams}
              onChange={(e) => setUseGrams(e.target.checked)}
              disabled={!selectedFood}
            />
            Use grams instead of visual portion
          </label>

          {!useGrams && selectedFood && selectedPortion && (
            <div className="portion-preview">
              <small>
                {selectedPortion}
                {selectedPortionGrams ? ` ≈ ${selectedPortionGrams} g` : ''} of {selectedFood}
                {' '}≈ {foodDatabase[selectedFood].portions[selectedPortion].calories * portionQty} kcal,{' '}
                {(+foodDatabase[selectedFood].portions[selectedPortion].protein * portionQty).toFixed(1)}g P,{' '}
                {(+foodDatabase[selectedFood].portions[selectedPortion].carbs * portionQty).toFixed(1)}g C,{' '}
                {(+foodDatabase[selectedFood].portions[selectedPortion].fat * portionQty).toFixed(1)}g F
              </small>
            </div>
          )}

          {useGrams && selectedFood && gramsValue && (
            <div className="portion-preview">
              <small>
                {gramsValue} g of {selectedFood} — values will be scaled from the nearest known portion.
              </small>
            </div>
          )}
        </section>

        <section className="food-log">
          <h2>Today's Food Log</h2>
          {foodLog.length === 0 ? (
            <p className="muted">No items logged yet.</p>
          ) : (
            <ul>
              {foodLog.map((item) => (
                <li key={item.id} className="log-item">
                  <div className="log-main">
                    <strong>{item.name}</strong> — <span className="chip">{item.portion}</span>
                  </div>
                  <div className="log-macros">
                    <span>{item.calories} kcal</span>
                    <span>{item.protein}g P</span>
                    <span>{item.carbs}g C</span>
                    <span>{item.fat}g F</span>
                  </div>
                  <button className="remove" onClick={() => removeFood(item.id)}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="recommendations">
          <div className="rec-header">
            <h2>Smart Meal Recommender</h2>
            <button onClick={() => setShowRecommendations(!showRecommendations)}>
              {showRecommendations ? 'Hide' : 'Show'} Suggestions
            </button>
          </div>
          {showRecommendations && (
            <>
              <p className="muted">
                Based on remaining goals: {Math.max(0, Math.round(remainingCalories))} kcal and {Math.max(0, Math.round(remainingProtein))}g protein
              </p>
              <div className="rec-list">
                {getRecommendations().length > 0 ? (
                  getRecommendations().map((meal, idx) => (
                    <div className="rec-card" key={idx}>
                      <div>
                        <strong>{meal.name}</strong>
                        <div className="rec-macros">
                          <span>{meal.calories} kcal</span>
                          <span>{meal.protein}g protein</span>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          const newEntry = {
                            id: Date.now(),
                            name: meal.name,
                            portion: 'Suggested meal',
                            calories: meal.calories,
                            protein: meal.protein,
                            carbs: 0,
                            fat: 0
                          };
                          setFoodLog((prev) => [...prev, newEntry]);
                          setConsumedToday((prev) => ({
                            calories: prev.calories + meal.calories,
                            protein: prev.protein + meal.protein,
                            carbs: prev.carbs,
                            fat: prev.fat
                          }));
                        }}
                      >
                        Quick Add
                      </button>
                    </div>
                  ))
                ) : (
                  <p>No recommendations fit your remaining calories. Try a lighter snack or adjust your target.</p>
                )}
              </div>
            </>
          )}
        </section>

        <div className="actions">
          <button
            className="secondary"
            onClick={() => {
              setFoodLog([]);
              setConsumedToday({ calories: 0, protein: 0, carbs: 0, fat: 0 });
            }}
          >
            Reset Day
          </button>
          <button className="secondary" onClick={() => setIsOnboarded(false)}>Edit Profile</button>
        </div>
      </div>
    </div>
  );
};

export default App;